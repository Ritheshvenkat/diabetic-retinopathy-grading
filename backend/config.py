"""
Configuration and preserved research constants for the
Diabetic Retinopathy Detection and Severity Grading system.
"""

from pathlib import Path

# Core directory paths
BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent
WORKSPACE_ROOT = PROJECT_ROOT.parent

# Dataset and pretrained checkpoints from the research experiments
COLAB_RESULTS_DIR = (
    WORKSPACE_ROOT
    / "Colab Notebooks-20261129T074544Z-1-001"
    / "Colab Notebooks"
    / "DR-P4-2-1"
    / "results"
)
IDRID_DIR = (
    WORKSPACE_ROOT
    / "Colab Notebooks-20261129T074544Z-1-001"
    / "Colab Notebooks"
    / "DR-P4-2-1"
    / "IDRID"
)
LOCAL_MODELS_DIR = PROJECT_ROOT / "models"

WEIGHTED_MODEL_PATH = COLAB_RESULTS_DIR / "resnet18_weighted_epoch5.pth"
BASELINE_MODEL_PATH = COLAB_RESULTS_DIR / "resnet18_baseline_epoch5.pth"

# Runtime storage
DATA_DIR = PROJECT_ROOT / "data"
UPLOAD_DIR = DATA_DIR / "uploads"
OUTPUT_DIR = DATA_DIR / "outputs"
DB_PATH = DATA_DIR / "predictions.db"

for _dir in (DATA_DIR, UPLOAD_DIR, OUTPUT_DIR, LOCAL_MODELS_DIR):
    _dir.mkdir(parents=True, exist_ok=True)

# Model & preprocessing constants (must match training pipeline)
INPUT_SIZE = 224
IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".tif", ".tiff"}
MAX_UPLOAD_BYTES = 20 * 1024 * 1024  # 20 MB

# Five-level ICDR Diabetic Retinopathy severity scale
DR_CLASSES = [
    {
        "grade": 0,
        "name": "No DR",
        "short_name": "No DR",
        "clinical_criteria": "Healthy retina with no observable microaneurysms, hemorrhages, or exudates.",
        "risk_level": "Low",
        "color": "#10b981",
        "recommendation": "Routine annual diabetic retinal screening recommended.",
    },
    {
        "grade": 1,
        "name": "Mild NPDR",
        "short_name": "Mild NPDR",
        "clinical_criteria": "Presence of microaneurysms only (10-30 microns in diameter).",
        "risk_level": "Low-Moderate",
        "color": "#3b82f6",
        "recommendation": "Repeat fundus examination in 6-12 months; monitor glycemic and blood pressure control. Note: Solitary microaneurysms are a known sensitivity limitation at 224x224 resolution.",
    },
    {
        "grade": 2,
        "name": "Moderate NPDR",
        "short_name": "Moderate NPDR",
        "clinical_criteria": "More than just microaneurysms (dot/blot hemorrhages, hard exudates, cotton-wool spots), but less than Severe NPDR.",
        "risk_level": "Moderate",
        "color": "#f59e0b",
        "recommendation": "Ophthalmology referral within 3-6 months for closer clinical monitoring.",
    },
    {
        "grade": 3,
        "name": "Severe NPDR",
        "short_name": "Severe NPDR",
        "clinical_criteria": "Extensive intraretinal hemorrhages in 4 quadrants, venous beading in 2+ quadrants, or prominent IRMA in 1+ quadrant (4-2-1 rule).",
        "risk_level": "High",
        "color": "#f97316",
        "recommendation": "Prompt ophthalmologist evaluation (within 2-4 weeks) due to high risk of progression to Proliferative DR.",
    },
    {
        "grade": 4,
        "name": "Proliferative DR",
        "short_name": "PDR",
        "clinical_criteria": "Neovascularization of the disc (NVD) or elsewhere (NVE), and/or vitreous/preretinal hemorrhage.",
        "risk_level": "Critical",
        "color": "#ef4444",
        "recommendation": "Urgent specialist ophthalmology referral for potential pan-retinal photocoagulation or anti-VEGF therapy.",
    },
]

CLASS_NAMES = [c["name"] for c in DR_CLASSES]

# Preserved experimental results from previous IDRiD evaluation (do not fabricate/alter)
PRESERVED_BENCHMARKS = {
    "dataset": "IDRiD (Indian Diabetic Retinopathy Image Dataset)",
    "total_images": 516,
    "split": {"train": 330, "validation": 83, "test": 103},
    "class_distribution": {
        "labels": CLASS_NAMES,
        "train": [107, 16, 109, 59, 39],
        "validation": [27, 4, 27, 15, 10],
        "test": [34, 5, 32, 19, 13],
    },
    "class_weights": [0.617, 4.125, 0.606, 1.119, 1.692],
    "test_comparison": {
        "baseline": {
            "model": "Baseline ResNet-18",
            "loss": "Standard Cross-Entropy",
            "accuracy_pct": 47.57,
            "macro_precision": 0.3616,
            "macro_recall": 0.3638,
            "macro_f1": 0.3489,
            "qwk": 0.5457,
            "mild_npdr_f1": 0.0,
            "severe_npdr_recall_pct": 57.9,
            "pdr_precision_pct": 33.3,
        },
        "weighted": {
            "model": "Class-Weighted ResNet-18",
            "loss": "Class-Weighted Cross-Entropy",
            "accuracy_pct": 54.37,
            "macro_precision": 0.5375,
            "macro_recall": 0.4277,
            "macro_f1": 0.4218,
            "qwk": 0.6734,
            "mild_npdr_f1": 0.0,
            "severe_npdr_recall_pct": 73.7,
            "pdr_precision_pct": 100.0,
        },
    },
    "validation_comparison": {
        "baseline": {
            "accuracy_pct": 62.65,
            "macro_f1": 0.4855,
            "qwk": 0.7369,
            "severe_npdr_recall_pct": 73.3,
            "pdr_precision_pct": 80.0,
        },
        "weighted": {
            "accuracy_pct": 61.45,
            "macro_f1": 0.5647,
            "qwk": 0.8033,
            "mild_npdr_f1": 0.6,
            "severe_npdr_recall_pct": 93.3,
            "pdr_precision_pct": 100.0,
        },
    },
    "known_limitation": (
        "Mild NPDR (Grade 1) detection remains an identified limitation (0.000 test F1) "
        "due to sub-pixel microaneurysm loss when downsampling 4288x2848 fundus images to 224x224 "
        "and low Grade 1 prevalence (4.9% of test set)."
    ),
}
