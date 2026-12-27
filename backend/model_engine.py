"""
Phases 3 & 4: PyTorch ResNet-18 model loader and 5-class Diabetic Retinopathy
severity classification engine (supporting both Class-Weighted and Baseline models).
"""

from pathlib import Path
from typing import Dict, Optional

import torch
import torch.nn as nn
import torch.nn.functional as F
from torchvision import models

from config import (
    BASELINE_MODEL_PATH,
    CLASS_NAMES,
    DR_CLASSES,
    WEIGHTED_MODEL_PATH,
)


class DRModelEngine:
    """Manages pretrained ResNet-18 models for 5-class DR severity grading."""

    def __init__(self) -> None:
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self._models: Dict[str, nn.Module] = {}
        self._metadata: Dict[str, Dict] = {}

    def _build_resnet18(self, num_classes: int = 5) -> nn.Module:
        model = models.resnet18(weights=None)
        model.fc = nn.Linear(model.fc.in_features, num_classes)
        return model

    def _resolve_checkpoint_path(self, variant: str) -> Path:
        if variant == "weighted":
            return WEIGHTED_MODEL_PATH
        if variant == "baseline":
            return BASELINE_MODEL_PATH
        raise ValueError(f"Unknown model variant '{variant}'. Expected 'weighted' or 'baseline'.")

    def get_model(self, variant: str = "weighted") -> nn.Module:
        """Load and cache the requested ResNet-18 checkpoint."""
        if variant in self._models:
            return self._models[variant]

        ckpt_path = self._resolve_checkpoint_path(variant)
        if not ckpt_path.exists():
            raise FileNotFoundError(
                f"Trained checkpoint for '{variant}' not found at {ckpt_path}."
            )

        checkpoint = torch.load(ckpt_path, map_location=self.device, weights_only=False)
        num_classes = int(checkpoint.get("num_classes", 5))
        model = self._build_resnet18(num_classes=num_classes)
        model.load_state_dict(checkpoint["model_state_dict"])
        model.to(self.device)
        model.eval()

        self._models[variant] = model
        self._metadata[variant] = {
            "variant": variant,
            "model_name": checkpoint.get("model_name", "ResNet-18"),
            "epoch": int(checkpoint.get("epoch", 5)),
            "input_size": int(checkpoint.get("input_size", 224)),
            "class_weights": checkpoint.get("class_weights"),
            "checkpoint_file": ckpt_path.name,
        }
        return model

    def get_status(self) -> Dict:
        """Report availability of both trained checkpoints."""
        return {
            "device": str(self.device),
            "weighted_available": WEIGHTED_MODEL_PATH.exists(),
            "baseline_available": BASELINE_MODEL_PATH.exists(),
            "loaded_variants": list(self._models.keys()),
        }

    def predict(self, input_tensor: torch.Tensor, variant: str = "weighted") -> Dict:
        """
        Run 5-class forward pass on a preprocessed (1, 3, 224, 224) tensor.
        Returns predicted grade, probabilities, confidence tier, and metadata.
        """
        model = self.get_model(variant)
        tensor = input_tensor.to(self.device)

        with torch.no_grad():
            logits = model(tensor)
            probs = F.softmax(logits, dim=1).squeeze(0).cpu().tolist()

        predicted_grade = int(max(range(len(probs)), key=lambda idx: probs[idx]))
        confidence = float(probs[predicted_grade])

        sorted_indices = sorted(range(len(probs)), key=lambda idx: probs[idx], reverse=True)
        runner_up_grade = int(sorted_indices[1])

        if confidence >= 0.70:
            confidence_tier = "High"
        elif confidence >= 0.45:
            confidence_tier = "Moderate"
        else:
            confidence_tier = "Low"

        grade_info = DR_CLASSES[predicted_grade]
        class_probabilities = [
            {
                "grade": idx,
                "name": CLASS_NAMES[idx],
                "probability": round(float(probs[idx]), 6),
                "percentage": round(float(probs[idx]) * 100.0, 2),
                "color": DR_CLASSES[idx]["color"],
            }
            for idx in range(len(probs))
        ]

        return {
            "model_variant": variant,
            "model_metadata": self._metadata.get(variant, {}),
            "predicted_grade": predicted_grade,
            "predicted_label": grade_info["name"],
            "risk_level": grade_info["risk_level"],
            "clinical_criteria": grade_info["clinical_criteria"],
            "recommendation": grade_info["recommendation"],
            "confidence_score": round(confidence, 6),
            "confidence_pct": round(confidence * 100.0, 2),
            "confidence_tier": confidence_tier,
            "runner_up": {
                "grade": runner_up_grade,
                "name": CLASS_NAMES[runner_up_grade],
                "percentage": round(float(probs[runner_up_grade]) * 100.0, 2),
            },
            "class_probabilities": class_probabilities,
        }


# Singleton engine instance for the Flask application
model_engine = DRModelEngine()
