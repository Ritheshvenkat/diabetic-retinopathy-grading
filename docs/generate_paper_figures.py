"""
Generates publication-grade IEEE figures (Figures 1 to 7) using real IDRiD data,
actual OpenCV preprocessing, actual ResNet-18 Grad-CAM & Quadrant outputs,
and preserved experimental metrics.
"""

import json
import sys
from pathlib import Path

import cv2
import matplotlib
matplotlib.use("Agg")
import matplotlib.patches as patches
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

DOCS_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = DOCS_DIR.parent
BACKEND_DIR = PROJECT_ROOT / "backend"
FIG_DIR = DOCS_DIR / "figures"
FIG_DIR.mkdir(parents=True, exist_ok=True)

sys.path.insert(0, str(BACKEND_DIR))

from config import CLASS_NAMES, COLAB_RESULTS_DIR, IDRID_DIR, PRESERVED_BENCHMARKS  # noqa: E402
from gradcam import GradCAMGenerator  # noqa: E402
from model_engine import model_engine  # noqa: E402
from preprocessing import load_and_audit_fundus, preprocess_for_model  # noqa: E402
from quadrant_analysis import analyze_quadrants  # noqa: E402


plt.rcParams["font.family"] = "DejaVu Sans"
plt.rcParams["axes.edgecolor"] = "#334155"
plt.rcParams["axes.linewidth"] = 0.8


def _draw_box(ax, x, y, w, h, title, subtitle="", facecolor="#f8fafc", edgecolor="#0f172a"):
    box = patches.FancyBboxPatch(
        (x, y),
        w,
        h,
        boxstyle="round,pad=0.02,rounding_size=0.02",
        facecolor=facecolor,
        edgecolor=edgecolor,
        linewidth=1.4,
    )
    ax.add_patch(box)
    if subtitle:
        ax.text(x + w / 2, y + h * 0.64, title, ha="center", va="center", fontsize=8.5, fontweight="bold", color="#0f172a")
        ax.text(x + w / 2, y + h * 0.30, subtitle, ha="center", va="center", fontsize=7.2, color="#475569")
    else:
        ax.text(x + w / 2, y + h / 2, title, ha="center", va="center", fontsize=8.5, fontweight="bold", color="#0f172a")


def _arrow(ax, x1, y1, x2, y2):
    ax.annotate(
        "",
        xy=(x2, y2),
        xytext=(x1, y1),
        arrowprops=dict(arrowstyle="-|>", color="#1e293b", lw=1.4),
    )


def fig1_system_architecture():
    fig, ax = plt.subplots(figsize=(11, 5.2), dpi=300)
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.axis("off")

    # Top row: Stages 1 to 4
    _draw_box(ax, 0.03, 0.62, 0.19, 0.24, "1. Fundus Image Input", "IDRiD / Clinical Upload\n(JPG, PNG, TIFF)", "#e0f2fe", "#0284c7")
    _draw_box(ax, 0.27, 0.62, 0.20, 0.24, "2. Image Preprocessing", "OpenCV ROI & Exposure Audit\n224x224 Resize + Norm", "#e0f2fe", "#0284c7")
    _draw_box(ax, 0.52, 0.62, 0.21, 0.24, "3. Deep Learning Model", "ResNet-18 Backbone\n(Weighted vs Standard CE)", "#dcfce7", "#15803d")
    _draw_box(ax, 0.78, 0.62, 0.19, 0.24, "4. 5-Class DR Grading", "ICDR Grades 0 to 4\nSoftmax Probabilities", "#dcfce7", "#15803d")

    _arrow(ax, 0.22, 0.74, 0.27, 0.74)
    _arrow(ax, 0.47, 0.74, 0.52, 0.74)
    _arrow(ax, 0.73, 0.74, 0.78, 0.74)

    # Bottom row: Stages 5 to 8
    _draw_box(ax, 0.03, 0.14, 0.20, 0.24, "8. Clinical Dashboard", "React + Chart.js UI\nSQLite Prediction History", "#f1f5f9", "#334155")
    _draw_box(ax, 0.28, 0.14, 0.21, 0.24, "7. Confidence & Summary", "Confidence Tier + Risk\nClinical XAI Explanation", "#fef3c7", "#b45309")
    _draw_box(ax, 0.54, 0.14, 0.20, 0.24, "6. Quadrant Analysis", "OD Localization (OS/OD)\nST, SN, IT, IN + Entropy", "#ede9fe", "#6d28d9")
    _draw_box(ax, 0.78, 0.14, 0.19, 0.24, "5. Grad-CAM XAI", "layer4[-1] Gradients\nJET Heatmap Overlay", "#ede9fe", "#6d28d9")

    _arrow(ax, 0.875, 0.62, 0.875, 0.38)
    _arrow(ax, 0.78, 0.26, 0.74, 0.26)
    _arrow(ax, 0.54, 0.26, 0.49, 0.26)
    _arrow(ax, 0.28, 0.26, 0.23, 0.26)

    ax.text(0.5, 0.94, "End-to-End Diabetic Retinopathy Grading & Explainable AI Architecture", ha="center", va="center", fontsize=11, fontweight="bold", color="#0f172a")
    plt.tight_layout()
    plt.savefig(FIG_DIR / "fig1_system_architecture.png", dpi=300, bbox_inches="tight")
    plt.close()


def _get_one_sample_per_grade():
    test_csv = IDRID_DIR / "b. Testing Set"
    df = pd.read_csv(IDRID_DIR / "b. IDRiD_Disease Grading_Testing Labels.csv", usecols=["Image name", "Retinopathy grade"]).dropna()
    df["Image name"] = df["Image name"].astype(str).str.strip()
    df["Retinopathy grade"] = df["Retinopathy grade"].astype(int)
    samples = {}
    for g in range(5):
        row = df[df["Retinopathy grade"] == g].iloc[0]
        samples[g] = test_csv / f"{row['Image name']}.jpg"
    return samples


def fig2_dataset_samples(samples):
    fig, axes = plt.subplots(1, 5, figsize=(13, 2.8), dpi=300)
    for g in range(5):
        rgb, _ = load_and_audit_fundus(samples[g])
        rgb_small = cv2.resize(rgb, (320, 224))
        axes[g].imshow(rgb_small)
        axes[g].set_title(f"Grade {g}: {CLASS_NAMES[g]}\n({samples[g].stem})", fontsize=8.5, fontweight="bold")
        axes[g].axis("off")
    plt.tight_layout()
    plt.savefig(FIG_DIR / "fig2_dataset_samples.png", dpi=300, bbox_inches="tight")
    plt.close()


def fig3_preprocessing_workflow(sample_path):
    tensor, resized_rgb, clahe_rgb, metrics = preprocess_for_model(sample_path)
    gray = cv2.cvtColor(resized_rgb, cv2.COLOR_RGB2GRAY)
    roi_mask = (gray > 15).astype(np.uint8) * 255

    # Normalized tensor visualization (min-max scaled for display)
    t_np = tensor.squeeze(0).permute(1, 2, 0).numpy()
    t_vis = (t_np - t_np.min()) / (t_np.max() - t_np.min() + 1e-8)

    fig, axes = plt.subplots(1, 4, figsize=(12, 3.1), dpi=300)
    panels = [
        (resized_rgb, f"1. Original Resized\n({metrics['original_width']}x{metrics['original_height']} -> 224x224)"),
        (roi_mask, f"2. Retinal ROI Mask\n(Coverage: {metrics['retina_coverage_pct']}%)"),
        (clahe_rgb, f"3. CLAHE Contrast\n({metrics['exposure_status']})"),
        (t_vis, "4. ImageNet Tensor\n(Normalized 3x224x224)"),
    ]
    for ax, (img, title) in zip(axes, panels):
        if img.ndim == 2:
            ax.imshow(img, cmap="gray")
        else:
            ax.imshow(img)
        ax.set_title(title, fontsize=8.5, fontweight="bold")
        ax.axis("off")
    plt.tight_layout()
    plt.savefig(FIG_DIR / "fig3_preprocessing_workflow.png", dpi=300, bbox_inches="tight")
    plt.close()


def fig4_model_architecture():
    fig, ax = plt.subplots(figsize=(11.5, 4.2), dpi=300)
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.axis("off")

    stages = [
        (0.02, "Input Tensor", "3 x 224 x 224\nImageNet Norm", "#e0f2fe", "#0284c7"),
        (0.18, "Stem + Layer 1-2", "Conv 7x7, BN, ReLU\n128 ch, 28 x 28", "#f1f5f9", "#334155"),
        (0.35, "Layer 3 + Layer 4", "Residual Blocks\n512 ch, 7 x 7\n(Grad-CAM Target)", "#ede9fe", "#6d28d9"),
        (0.53, "Global Avg Pool", "512-dim Feature\nVector", "#f1f5f9", "#334155"),
        (0.69, "Adapted FC Head", "Linear(512 -> 5)\nClass-Weighted CE", "#dcfce7", "#15803d"),
        (0.85, "Softmax Output", "Grades 0, 1, 2, 3, 4\n+ Probabilities", "#fef3c7", "#b45309"),
    ]
    for i, (x, title, sub, fc, ec) in enumerate(stages):
        _draw_box(ax, x, 0.32, 0.13, 0.36, title, sub, fc, ec)
        if i < len(stages) - 1:
            next_x = stages[i + 1][0]
            _arrow(ax, x + 0.13, 0.50, next_x, 0.50)

    ax.text(0.5, 0.85, "Adapted ResNet-18 Architecture for Five-Class Diabetic Retinopathy Grading", ha="center", va="center", fontsize=11, fontweight="bold")
    plt.tight_layout()
    plt.savefig(FIG_DIR / "fig4_model_architecture.png", dpi=300, bbox_inches="tight")
    plt.close()


def fig5_training_and_comparison():
    base_hist = json.loads((COLAB_RESULTS_DIR / "baseline_training_history.json").read_text(encoding="utf-8"))
    wt_hist = json.loads((COLAB_RESULTS_DIR / "weighted_training_history.json").read_text(encoding="utf-8"))
    epochs = [1, 2, 3, 4, 5]

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(11.5, 4.2), dpi=300)

    ax1.plot(epochs, base_hist["val_macro_f1"], marker="o", label="Baseline Val Macro-F1", color="#64748b", lw=2)
    ax1.plot(epochs, wt_hist["val_macro_f1"], marker="s", label="Class-Weighted Val Macro-F1", color="#0284c7", lw=2)
    ax1.plot(epochs, wt_hist["val_qwk"], marker="^", linestyle="--", label="Class-Weighted Val QWK", color="#0d9488", lw=2)
    ax1.set_title("Validation Macro-F1 & QWK Across 5 Epochs", fontsize=10, fontweight="bold")
    ax1.set_xlabel("Epoch")
    ax1.set_ylabel("Score")
    ax1.set_xticks(epochs)
    ax1.set_ylim(0.3, 0.9)
    ax1.grid(alpha=0.25)
    ax1.legend(fontsize=8)

    b = PRESERVED_BENCHMARKS["test_comparison"]["baseline"]
    w = PRESERVED_BENCHMARKS["test_comparison"]["weighted"]
    metrics = ["Accuracy\n(%)", "QWK\n(x100)", "Severe NPDR\nRecall (%)", "PDR\nPrecision (%)"]
    b_vals = [b["accuracy_pct"], b["qwk"] * 100, b["severe_npdr_recall_pct"], b["pdr_precision_pct"]]
    w_vals = [w["accuracy_pct"], w["qwk"] * 100, w["severe_npdr_recall_pct"], w["pdr_precision_pct"]]

    x = np.arange(len(metrics))
    width = 0.34
    ax2.bar(x - width / 2, b_vals, width, label="Baseline (Standard CE)", color="#94a3b8")
    ax2.bar(x + width / 2, w_vals, width, label="Class-Weighted CE", color="#0284c7")
    ax2.set_title("Held-Out Test Comparison (103 IDRiD Images)", fontsize=10, fontweight="bold")
    ax2.set_xticks(x)
    ax2.set_xticklabels(metrics, fontsize=8.5)
    ax2.set_ylim(0, 112)
    ax2.grid(axis="y", alpha=0.25)
    ax2.legend(fontsize=8)
    for i, (bv, wv) in enumerate(zip(b_vals, w_vals)):
        ax2.text(i - width / 2, bv + 2, f"{bv:.1f}", ha="center", fontsize=7.5)
        ax2.text(i + width / 2, wv + 2, f"{wv:.1f}", ha="center", fontsize=7.5, fontweight="bold")

    plt.tight_layout()
    plt.savefig(FIG_DIR / "fig5_classification_comparison.png", dpi=300, bbox_inches="tight")
    plt.close()


def fig6_and_fig7_gradcam_quadrants(samples):
    model = model_engine.get_model("weighted")
    gradcam = GradCAMGenerator(model)

    selected_grades = [0, 2, 3, 4]
    fig_gc, axes_gc = plt.subplots(1, 4, figsize=(12.5, 3.2), dpi=300)
    fig_qd, axes_qd = plt.subplots(1, 4, figsize=(12.5, 3.2), dpi=300)

    for idx, g in enumerate(selected_grades):
        tensor, resized_rgb, _, _ = preprocess_for_model(samples[g])
        pred = model_engine.predict(tensor, variant="weighted")
        cam_224, overlay_rgb, gstats = gradcam.generate(tensor, resized_rgb, target_class=pred["predicted_grade"])
        qdata, qcanvas = analyze_quadrants(cam_224, resized_rgb, overlay_rgb)

        axes_gc[idx].imshow(overlay_rgb)
        axes_gc[idx].set_title(
            f"True G{g} -> Pred G{pred['predicted_grade']}\n({pred['confidence_pct']:.1f}% • Focal {gstats['high_activation_area_pct']}%)",
            fontsize=8,
            fontweight="bold",
        )
        axes_gc[idx].axis("off")

        axes_qd[idx].imshow(qcanvas)
        axes_qd[idx].set_title(
            f"{qdata['orientation']['eye_laterality']} • Dom: {qdata['summary']['dominant_quadrant']}\nEntropy: {qdata['summary']['shannon_entropy']}",
            fontsize=8,
            fontweight="bold",
        )
        axes_qd[idx].axis("off")

    fig_gc.tight_layout()
    fig_gc.savefig(FIG_DIR / "fig6_gradcam_visualization.png", dpi=300, bbox_inches="tight")
    plt.close(fig_gc)

    fig_qd.tight_layout()
    fig_qd.savefig(FIG_DIR / "fig7_quadrant_analysis.png", dpi=300, bbox_inches="tight")
    plt.close(fig_qd)


def main():
    samples = _get_one_sample_per_grade()
    fig1_system_architecture()
    fig2_dataset_samples(samples)
    fig3_preprocessing_workflow(samples[3])
    fig4_model_architecture()
    fig5_training_and_comparison()
    fig6_and_fig7_gradcam_quadrants(samples)
    print("Generated Figures 1-7 in", FIG_DIR)


if __name__ == "__main__":
    main()
