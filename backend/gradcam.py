"""
Phase 5: Grad-CAM explainability engine on ResNet-18 layer4.
Generates class-discriminative localization maps and JET heatmap overlays.
"""

from typing import Dict, Optional, Tuple

import cv2
import numpy as np
import torch
import torch.nn as nn


class GradCAMGenerator:
    """Computes Grad-CAM heatmaps for ResNet-18 layer4."""

    def __init__(self, model: nn.Module, target_layer: Optional[nn.Module] = None) -> None:
        self.model = model
        self.target_layer = target_layer if target_layer is not None else model.layer4[-1]
        self._activations = None
        self._gradients = None

    def generate(
        self,
        input_tensor: torch.Tensor,
        rgb_224: np.ndarray,
        target_class: Optional[int] = None,
    ) -> Tuple[np.ndarray, np.ndarray, Dict]:
        """
        Compute Grad-CAM for `target_class` (or argmax if None).
        Returns:
          - cam_224: float32 array in [0, 1] of shape (224, 224)
          - overlay_rgb: uint8 RGB image (224, 224, 3) with JET heatmap blended
          - stats: spatial attention summary statistics
        """
        device = next(self.model.parameters()).device
        tensor = input_tensor.to(device).clone().detach().requires_grad_(True)

        activations = []
        gradients = []

        def forward_hook(_module, _inp, out):
            activations.append(out.detach())

        def backward_hook(_module, _grad_in, grad_out):
            gradients.append(grad_out[0].detach())

        fwd_handle = self.target_layer.register_forward_hook(forward_hook)
        bwd_handle = self.target_layer.register_full_backward_hook(backward_hook)

        try:
            self.model.zero_grad(set_to_none=True)
            logits = self.model(tensor)
            if target_class is None:
                target_class = int(logits.argmax(dim=1).item())

            score = logits[0, target_class]
            score.backward()

            act = activations[0].squeeze(0)   # (C, H, W) -> (512, 7, 7)
            grad = gradients[0].squeeze(0)    # (C, H, W) -> (512, 7, 7)

            # Global average pooling of gradients across spatial dimensions
            weights = grad.mean(dim=(1, 2))   # (512,)
            cam = torch.zeros(act.shape[1:], dtype=torch.float32, device=device)
            for idx, w in enumerate(weights):
                cam += w * act[idx]

            cam = torch.relu(cam).cpu().numpy()
            cam_max = float(cam.max())
            if cam_max > 1e-8:
                cam = cam / cam_max
            else:
                cam = np.zeros_like(cam, dtype=np.float32)

            cam_224 = cv2.resize(cam, (rgb_224.shape[1], rgb_224.shape[0]), interpolation=cv2.INTER_CUBIC)
            cam_224 = np.clip(cam_224, 0.0, 1.0).astype(np.float32)

            # Mask out outer black camera aperture so heatmap focuses on retina
            gray_224 = cv2.cvtColor(rgb_224, cv2.COLOR_RGB2GRAY)
            retina_mask = (gray_224 > 12).astype(np.float32)
            cam_masked = cam_224 * retina_mask
            if cam_masked.max() > 1e-8:
                cam_masked = cam_masked / cam_masked.max()

            heatmap_uint8 = np.uint8(255 * cam_masked)
            heatmap_bgr = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)
            heatmap_rgb = cv2.cvtColor(heatmap_bgr, cv2.COLOR_BGR2RGB)

            overlay = cv2.addWeighted(rgb_224, 0.58, heatmap_rgb, 0.42, 0)

            high_activation_pct = round(float(np.mean(cam_masked > 0.6) * 100.0), 2)
            peak_yx = np.unravel_index(int(np.argmax(cam_masked)), cam_masked.shape)

            stats = {
                "target_layer": "layer4[-1] (7x7x512)",
                "target_class": int(target_class),
                "high_activation_area_pct": high_activation_pct,
                "peak_activation_coords": {"y": int(peak_yx[0]), "x": int(peak_yx[1])},
                "mean_activation": round(float(np.mean(cam_masked)), 4),
            }
            return cam_masked, overlay, stats
        finally:
            fwd_handle.remove()
            bwd_handle.remove()
