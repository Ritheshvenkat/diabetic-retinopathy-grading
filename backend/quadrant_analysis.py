"""
Phase 6: Anatomical Quadrant Orientation & Feature Energy Analysis.
Detects optic disc laterality (OS vs OD) and maps Grad-CAM activations
to Superior Temporal (ST), Superior Nasal (SN), Inferior Temporal (IT),
and Inferior Nasal (IN) quadrants.
"""

import math
from typing import Dict, Tuple

import cv2
import numpy as np


QUADRANT_FULL_NAMES = {
    "ST": "Superior Temporal",
    "SN": "Superior Nasal",
    "IT": "Inferior Temporal",
    "IN": "Inferior Nasal",
}


def detect_optic_disc_and_laterality(rgb_224: np.ndarray) -> Dict:
    """
    Locate the bright optic disc center using red-green reflectance inside
    an eroded retinal ROI mask, then infer Left Eye (OS) vs Right Eye (OD).
    """
    h, w = rgb_224.shape[:2]
    gray = cv2.cvtColor(rgb_224, cv2.COLOR_RGB2GRAY)

    # Erode the retinal mask to avoid bright edge artifacts along the circular rim
    roi_mask = (gray > 18).astype(np.uint8)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21))
    inner_roi = cv2.erode(roi_mask, kernel, iterations=1)
    if np.count_nonzero(inner_roi) < 50:
        inner_roi = roi_mask

    # Optic disc exhibits high combined red + green reflectance
    red = rgb_224[:, :, 0].astype(np.float32)
    green = rgb_224[:, :, 1].astype(np.float32)
    rg_score = 0.6 * red + 0.4 * green
    blurred = cv2.GaussianBlur(rg_score, (25, 25), 0)
    masked_score = blurred * inner_roi.astype(np.float32)

    od_y, od_x = np.unravel_index(int(np.argmax(masked_score)), masked_score.shape)

    # Anatomical anchor: Optic Disc is strictly Nasal
    if od_x < w / 2.0:
        eye_laterality = "Left Eye (OS)"
        laterality_code = "OS"
        nasal_side = "Left"
        temporal_side = "Right"
    else:
        eye_laterality = "Right Eye (OD)"
        laterality_code = "OD"
        nasal_side = "Right"
        temporal_side = "Left"

    return {
        "optic_disc_coords": {"x": int(od_x), "y": int(od_y)},
        "eye_laterality": eye_laterality,
        "laterality_code": laterality_code,
        "nasal_side": nasal_side,
        "temporal_side": temporal_side,
    }


def analyze_quadrants(
    cam_224: np.ndarray,
    rgb_224: np.ndarray,
    overlay_rgb: np.ndarray,
) -> Tuple[Dict, np.ndarray]:
    """
    Partition the Grad-CAM activation map into ST, SN, IT, IN quadrants
    based on detected OS/OD laterality, compute normalized energy shares
    and Shannon entropy, and render a crisp annotated quadrant visualization.
    """
    h, w = cam_224.shape[:2]
    cy, cx = h // 2, w // 2
    orientation = detect_optic_disc_and_laterality(rgb_224)

    top_left = float(np.sum(cam_224[:cy, :cx]))
    top_right = float(np.sum(cam_224[:cy, cx:]))
    bottom_left = float(np.sum(cam_224[cy:, :cx]))
    bottom_right = float(np.sum(cam_224[cy:, cx:]))

    if orientation["laterality_code"] == "OS":
        # Optic disc on Left -> Left is Nasal, Right is Temporal
        raw = {
            "SN": top_left,
            "ST": top_right,
            "IN": bottom_left,
            "IT": bottom_right,
        }
        positions = {
            "SN": (12, 24),
            "ST": (cx + 12, 24),
            "IN": (12, h - 18),
            "IT": (cx + 12, h - 18),
        }
    else:
        # Optic disc on Right -> Left is Temporal, Right is Nasal
        raw = {
            "ST": top_left,
            "SN": top_right,
            "IT": bottom_left,
            "IN": bottom_right,
        }
        positions = {
            "ST": (12, 24),
            "SN": (cx + 12, 24),
            "IT": (12, h - 18),
            "IN": (cx + 12, h - 18),
        }

    total_energy = sum(raw.values())
    if total_energy <= 1e-8:
        percentages = {k: 25.0 for k in ("ST", "SN", "IT", "IN")}
    else:
        percentages = {k: round((raw[k] / total_energy) * 100.0, 2) for k in ("ST", "SN", "IT", "IN")}

    # Normalized Shannon entropy in [0, 1] (1.0 = uniform pan-retinal distribution)
    probs = [max(percentages[k] / 100.0, 1e-12) for k in ("ST", "SN", "IT", "IN")]
    entropy = -sum(p * math.log(p) for p in probs) / math.log(4.0)
    entropy = round(float(entropy), 3)

    dominant_code = max(("ST", "SN", "IT", "IN"), key=lambda k: percentages[k])
    superior_total = round(percentages["ST"] + percentages["SN"], 2)
    inferior_total = round(percentages["IT"] + percentages["IN"], 2)
    temporal_total = round(percentages["ST"] + percentages["IT"], 2)
    nasal_total = round(percentages["SN"] + percentages["IN"], 2)

    if entropy >= 0.90:
        spatial_pattern = "Pan-retinal / Symmetric Distribution"
    elif superior_total >= 58.0:
        spatial_pattern = "Superior Quadrant Predominance"
    elif inferior_total >= 58.0:
        spatial_pattern = "Inferior Quadrant Predominance"
    else:
        spatial_pattern = f"Focal {QUADRANT_FULL_NAMES[dominant_code]} Dominance"

    # Render crisp 448x448 annotated quadrant image
    canvas = cv2.resize(overlay_rgb, (448, 448), interpolation=cv2.INTER_CUBIC)
    c_mid = 224
    cv2.line(canvas, (c_mid, 0), (c_mid, 448), (255, 255, 255), 1, cv2.LINE_AA)
    cv2.line(canvas, (0, c_mid), (448, c_mid), (255, 255, 255), 1, cv2.LINE_AA)

    # Mark optic disc center
    od_x = orientation["optic_disc_coords"]["x"] * 2
    od_y = orientation["optic_disc_coords"]["y"] * 2
    cv2.circle(canvas, (od_x, od_y), 14, (56, 189, 248), 2, cv2.LINE_AA)
    cv2.putText(
        canvas,
        "OD",
        (max(4, od_x - 12), max(16, od_y - 18)),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.45,
        (56, 189, 248),
        1,
        cv2.LINE_AA,
    )

    for code, (px, py) in positions.items():
        sx, sy = px * 2, py * 2
        label = f"{code}: {percentages[code]:.1f}%"
        cv2.putText(canvas, label, (sx, sy), cv2.FONT_HERSHEY_SIMPLEX, 0.58, (15, 23, 42), 3, cv2.LINE_AA)
        cv2.putText(canvas, label, (sx, sy), cv2.FONT_HERSHEY_SIMPLEX, 0.58, (248, 250, 252), 1, cv2.LINE_AA)

    quadrant_result = {
        "orientation": orientation,
        "energies": {
            code: {
                "code": code,
                "name": QUADRANT_FULL_NAMES[code],
                "percentage": percentages[code],
            }
            for code in ("ST", "SN", "IT", "IN")
        },
        "summary": {
            "dominant_quadrant": dominant_code,
            "dominant_quadrant_name": QUADRANT_FULL_NAMES[dominant_code],
            "dominant_percentage": percentages[dominant_code],
            "superior_pct": superior_total,
            "inferior_pct": inferior_total,
            "temporal_pct": temporal_total,
            "nasal_pct": nasal_total,
            "shannon_entropy": entropy,
            "spatial_pattern": spatial_pattern,
        },
    }
    return quadrant_result, canvas
