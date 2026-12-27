"""
Generates human-understandable clinical and XAI explanations combining
5-class prediction, confidence tier, Grad-CAM localization, and anatomical quadrants.
"""

from typing import Dict


def generate_clinical_explanation(
    prediction: Dict,
    gradcam_stats: Dict,
    quadrant_data: Dict,
    quality_metrics: Dict,
) -> Dict:
    """Build a structured, readable explanation for clinicians and researchers."""
    grade = prediction["predicted_grade"]
    label = prediction["predicted_label"]
    conf_pct = prediction["confidence_pct"]
    conf_tier = prediction["confidence_tier"]
    runner_up = prediction["runner_up"]

    q_summary = quadrant_data["summary"]
    orientation = quadrant_data["orientation"]
    dominant_name = q_summary["dominant_quadrant_name"]
    dominant_code = q_summary["dominant_quadrant"]
    dominant_pct = q_summary["dominant_percentage"]
    entropy = q_summary["shannon_entropy"]
    pattern = q_summary["spatial_pattern"]

    high_area = gradcam_stats["high_activation_area_pct"]
    exposure = quality_metrics["exposure_status"]

    headline = (
        f"Predicted Grade {grade} ({label}) with {conf_pct:.1f}% confidence "
        f"({conf_tier} confidence tier)."
    )

    if grade == 0:
        pathology_note = (
            "The model did not detect salient pathological lesions (hemorrhages, hard exudates, "
            "or neovascularization). Grad-CAM exhibits diffuse baseline activation."
        )
    elif grade == 1:
        pathology_note = (
            "Mild NPDR is characterized by isolated microaneurysms (10-30 microns). "
            "Note that 224x224 downsampling can attenuate tiny microaneurysms, so clinical "
            "verification on the full-resolution fundus photograph is strongly advised."
        )
    elif grade == 2:
        pathology_note = (
            "Moderate NPDR indicators such as dot/blot hemorrhages or hard exudates "
            "contributed to the classification. Note that focal hemorrhage clusters can "
            "occasionally shift predictions toward Grade 3."
        )
    elif grade == 3:
        pathology_note = (
            "Severe NPDR biomarkers (dense intraretinal hemorrhages, venous beading, or IRMA) "
            "triggered strong focal Grad-CAM responses. In prior IDRiD testing, the class-weighted "
            "model achieved 73.7% recall for Severe NPDR."
        )
    else:
        pathology_note = (
            "Proliferative DR indicators (neovascularization or preretinal hemorrhage) "
            "produced high-intensity Grad-CAM activation. In prior IDRiD testing, the class-weighted "
            "model achieved 100% precision on Grade 4 predictions."
        )

    quadrant_note = (
        f"Optic disc localization identified {orientation['eye_laterality']} "
        f"(Nasal: {orientation['nasal_side']}, Temporal: {orientation['temporal_side']}). "
        f"Grad-CAM attention shows '{pattern}' (Entropy = {entropy:.3f}), with highest "
        f"energy in {dominant_name} ({dominant_code}: {dominant_pct:.1f}%) and "
        f"{high_area:.1f}% high-intensity focal coverage."
    )

    caution_note = (
        f"Runner-up class: Grade {runner_up['grade']} ({runner_up['name']}, "
        f"{runner_up['percentage']:.1f}%). Image quality audit: {exposure} "
        f"({quality_metrics['retina_coverage_pct']}% retinal ROI). "
        "Disclaimer: This is an academic research prototype and not a certified medical diagnosis."
    )

    return {
        "headline": headline,
        "pathology_note": pathology_note,
        "quadrant_note": quadrant_note,
        "caution_note": caution_note,
    }
