"""
Phase 2: Retinal fundus image validation, OpenCV illumination audit,
and PyTorch tensor preprocessing pipeline.
"""

from pathlib import Path
from typing import Dict, Tuple

import cv2
import numpy as np
import torch
from PIL import Image
from torchvision import transforms

from config import ALLOWED_EXTENSIONS, IMAGENET_MEAN, IMAGENET_STD, INPUT_SIZE


class ImageValidationError(ValueError):
    """Raised when an uploaded image fails format, size, or quality checks."""


# Exact validation transform used during ResNet-18 training/evaluation
INFERENCE_TRANSFORM = transforms.Compose(
    [
        transforms.Resize((INPUT_SIZE, INPUT_SIZE)),
        transforms.ToTensor(),
        transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
    ]
)


def validate_image_file(file_path: Path) -> None:
    """Validate file existence, extension, and readability."""
    if not file_path.exists() or not file_path.is_file():
        raise ImageValidationError("Uploaded file could not be located on disk.")
    if file_path.suffix.lower() not in ALLOWED_EXTENSIONS:
        raise ImageValidationError(
            f"Unsupported file type '{file_path.suffix}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}"
        )
    if file_path.stat().st_size == 0:
        raise ImageValidationError("Uploaded file is empty (0 bytes).")


def load_and_audit_fundus(file_path: Path) -> Tuple[np.ndarray, Dict]:
    """
    Load an image with OpenCV, validate dimensions, and compute
    retinal aperture coverage and exposure metrics.
    Returns (rgb_image, quality_metrics).
    """
    validate_image_file(file_path)

    bgr = cv2.imread(str(file_path), cv2.IMREAD_COLOR)
    if bgr is None or bgr.size == 0:
        raise ImageValidationError("File is corrupt or not a valid image.")

    height, width = bgr.shape[:2]
    if height < 64 or width < 64:
        raise ImageValidationError(
            f"Image resolution ({width}x{height}) is too small. Minimum 64x64 required."
        )

    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)

    # Separate illuminated fundus ROI from circular black camera aperture
    roi_mask = gray > 15
    total_pixels = float(height * width)
    roi_pixels = int(np.count_nonzero(roi_mask))
    retina_coverage_pct = round((roi_pixels / total_pixels) * 100.0, 2)

    if retina_coverage_pct < 5.0:
        raise ImageValidationError(
            "Image appears blank or lacks an illuminated retinal field of view."
        )

    mean_intensity = float(np.mean(gray[roi_mask]))
    std_intensity = float(np.std(gray[roi_mask]))

    if mean_intensity < 45:
        exposure_status = "Dark / Underexposed"
    elif mean_intensity > 215:
        exposure_status = "Bright / Overexposed"
    else:
        exposure_status = "Normal Exposure"

    quality_metrics = {
        "original_width": int(width),
        "original_height": int(height),
        "aspect_ratio": round(width / height, 3),
        "retina_coverage_pct": retina_coverage_pct,
        "aperture_mask_pct": round(100.0 - retina_coverage_pct, 2),
        "mean_roi_intensity": round(mean_intensity, 2),
        "contrast_std": round(std_intensity, 2),
        "exposure_status": exposure_status,
        "target_input_size": f"{INPUT_SIZE}x{INPUT_SIZE}",
    }
    return rgb, quality_metrics


def create_clahe_enhanced_preview(rgb_image: np.ndarray, size: int = INPUT_SIZE) -> np.ndarray:
    """
    Resize image to (size, size) and apply CLAHE on the L-channel in LAB space
    to highlight micro-vascular structures for visual inspection.
    """
    resized = cv2.resize(rgb_image, (size, size), interpolation=cv2.INTER_AREA)
    lab = cv2.cvtColor(resized, cv2.COLOR_RGB2LAB)
    l_chan, a_chan, b_chan = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    l_enhanced = clahe.apply(l_chan)
    merged = cv2.merge((l_enhanced, a_chan, b_chan))
    return cv2.cvtColor(merged, cv2.COLOR_LAB2RGB)


def preprocess_for_model(file_path: Path) -> Tuple[torch.Tensor, np.ndarray, np.ndarray, Dict]:
    """
    Full Phase 2 preprocessing pipeline:
      1. Validate & load image via OpenCV
      2. Compute retinal illumination & ROI metrics
      3. Resize to 224x224 and generate CLAHE diagnostic preview
      4. Convert to ImageNet-normalized PyTorch tensor (1, 3, 224, 224)
    """
    rgb_original, quality_metrics = load_and_audit_fundus(file_path)
    resized_rgb = cv2.resize(rgb_original, (INPUT_SIZE, INPUT_SIZE), interpolation=cv2.INTER_AREA)
    clahe_rgb = create_clahe_enhanced_preview(rgb_original, size=INPUT_SIZE)

    pil_img = Image.fromarray(rgb_original)
    tensor = INFERENCE_TRANSFORM(pil_img).unsqueeze(0)

    return tensor, resized_rgb, clahe_rgb, quality_metrics
