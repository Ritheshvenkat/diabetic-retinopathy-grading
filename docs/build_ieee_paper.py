"""
Generates the complete IEEE-style conference research paper in DOCX format:
'Deep Learning-Based Diabetic Retinopathy Detection and Severity Grading Using Retinal Fundus Images'
"""

from pathlib import Path
from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

DOCS_DIR = Path(__file__).resolve().parent
FIG_DIR = DOCS_DIR / "figures"
OUT_DOCX = DOCS_DIR / "IEEE_Conference_Paper_Diabetic_Retinopathy.docx"


def set_cell_shading(cell, fill_hex: str) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill_hex)
    tc_pr.append(shd)


def set_cell_margins(cell, top=80, bottom=80, left=110, right=110) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_mar = OxmlElement("w:tcMar")
    for side, val in (("top", top), ("bottom", bottom), ("left", left), ("right", right)):
        node = OxmlElement(f"w:{side}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tc_mar.append(node)
    tc_pr.append(tc_mar)


def add_heading_1(doc: Document, text: str) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.keep_with_next = True
    run = p.add_run(text)
    run.bold = True
    run.font.name = "Times New Roman"
    run.font.size = Pt(12)
    run.font.color.rgb = RGBColor(15, 34, 64)


def add_heading_2(doc: Document, text: str) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.keep_with_next = True
    run = p.add_run(text)
    run.bold = True
    run.italic = True
    run.font.name = "Times New Roman"
    run.font.size = Pt(10.5)
    run.font.color.rgb = RGBColor(31, 78, 121)


def add_body(doc: Document, text: str, bold_prefix: str = "") -> None:
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(5)
    p.paragraph_format.line_spacing = 1.15
    if bold_prefix:
        r_pre = p.add_run(bold_prefix)
        r_pre.bold = True
        r_pre.font.name = "Times New Roman"
        r_pre.font.size = Pt(10)
    run = p.add_run(text)
    run.font.name = "Times New Roman"
    run.font.size = Pt(10)


def add_bullet(doc: Document, text: str, bold_prefix: str = "") -> None:
    p = doc.add_paragraph(style="List Bullet")
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.line_spacing = 1.12
    if bold_prefix:
        r_pre = p.add_run(bold_prefix)
        r_pre.bold = True
        r_pre.font.name = "Times New Roman"
        r_pre.font.size = Pt(10)
    run = p.add_run(text)
    run.font.name = "Times New Roman"
    run.font.size = Pt(10)


def add_figure(doc: Document, img_path: Path, caption: str, width_inches: float = 6.3) -> None:
    if not img_path.exists():
        add_body(doc, f"[Figure missing: {img_path.name} — mark for verification]")
        return
    p_img = doc.add_paragraph()
    p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_img.paragraph_format.space_before = Pt(6)
    p_img.paragraph_format.space_after = Pt(2)
    p_img.paragraph_format.keep_with_next = True
    p_img.add_run().add_picture(str(img_path), width=Inches(width_inches))

    p_cap = doc.add_paragraph()
    p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_cap.paragraph_format.space_after = Pt(8)
    r_cap = p_cap.add_run(caption)
    r_cap.italic = True
    r_cap.font.name = "Times New Roman"
    r_cap.font.size = Pt(9)
    r_cap.font.color.rgb = RGBColor(51, 65, 85)


def add_table(doc: Document, caption: str, headers: list, rows: list) -> None:
    p_cap = doc.add_paragraph()
    p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_cap.paragraph_format.space_before = Pt(6)
    p_cap.paragraph_format.space_after = Pt(3)
    p_cap.paragraph_format.keep_with_next = True
    r_cap = p_cap.add_run(caption)
    r_cap.bold = True
    r_cap.font.name = "Times New Roman"
    r_cap.font.size = Pt(9.5)

    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.style = "Table Grid"

    hdr_cells = table.rows[0].cells
    for idx, h in enumerate(headers):
        set_cell_shading(hdr_cells[idx], "0F2240")
        set_cell_margins(hdr_cells[idx])
        p = hdr_cells[idx].paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(str(h))
        r.bold = True
        r.font.name = "Times New Roman"
        r.font.size = Pt(8.8)
        r.font.color.rgb = RGBColor(255, 255, 255)

    for r_idx, row in enumerate(rows):
        cells = table.rows[r_idx + 1].cells
        bg = "F8FAFC" if r_idx % 2 == 1 else "FFFFFF"
        for c_idx, val in enumerate(row):
            set_cell_shading(cells[c_idx], bg)
            set_cell_margins(cells[c_idx])
            p = cells[c_idx].paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            r = p.add_run(str(val))
            r.font.name = "Times New Roman"
            r.font.size = Pt(8.6)

    sp = doc.add_paragraph()
    sp.paragraph_format.space_after = Pt(4)


def build_paper() -> None:
    doc = Document()
    for section in doc.sections:
        section.top_margin = Inches(0.75)
        section.bottom_margin = Inches(0.75)
        section.left_margin = Inches(0.75)
        section.right_margin = Inches(0.75)

    # 1. Title and Author Details
    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_title.paragraph_format.space_after = Pt(6)
    r_t = p_title.add_run(
        "Deep Learning-Based Diabetic Retinopathy Detection and Severity Grading "
        "Using Retinal Fundus Images"
    )
    r_t.bold = True
    r_t.font.name = "Times New Roman"
    r_t.font.size = Pt(16)
    r_t.font.color.rgb = RGBColor(15, 34, 64)

    p_auth = doc.add_paragraph()
    p_auth.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_auth.paragraph_format.space_after = Pt(10)
    r_a = p_auth.add_run(
        "Department of Computer Science and Engineering\n"
        "[Author Names & Affiliation — Marked for Verification]\n"
        "Mini Project Research Paper | Academic Year 2025–2026"
    )
    r_a.italic = True
    r_a.font.name = "Times New Roman"
    r_a.font.size = Pt(10)
    r_a.font.color.rgb = RGBColor(71, 85, 105)

    # 2. Abstract
    add_heading_1(doc, "Abstract")
    add_body(
        doc,
        "Diabetic Retinopathy (DR) is a progressive microvascular complication of diabetes mellitus and a "
        "leading cause of preventable blindness worldwide. Automated screening using deep learning can "
        "alleviate clinical bottlenecks, yet many existing systems operate as opaque black boxes or "
        "collapse severity into binary referral decisions. This paper presents an end-to-end, explainable "
        "five-class DR severity grading system built on an ImageNet-pretrained ResNet-18 backbone and "
        "evaluated on the Indian Diabetic Retinopathy Image Dataset (IDRiD, 516 images). The system "
        "classifies retinal fundus photographs across the five International Clinical Diabetic Retinopathy "
        "(ICDR) stages: Grade 0 (No DR), Grade 1 (Mild NPDR), Grade 2 (Moderate NPDR), Grade 3 (Severe NPDR), "
        "and Grade 4 (Proliferative DR). To address severe class imbalance—where Mild NPDR represents only "
        "4.8% of the dataset—we compare standard unweighted cross-entropy against inverse-frequency "
        "class-weighted cross-entropy. On the 103-image held-out test set, class-weighted training improved "
        "overall accuracy from 47.57% to 54.37%, Quadratic Weighted Kappa (QWK) from 0.5457 to 0.6734, "
        "Severe NPDR recall from 57.9% to 73.7%, and Proliferative DR precision from 33.3% to 100.0%, "
        "while Mild NPDR detection remained an open resolution-limited challenge (0.000 test F1). To "
        "provide clinical transparency, we integrate Gradient-weighted Class Activation Mapping (Grad-CAM) "
        "on the final convolutional block alongside an automated anatomical quadrant analysis module that "
        "localizes the optic disc to determine eye laterality (OS vs. OD) and quantifies normalized "
        "activation energy across Superior Temporal (ST), Superior Nasal (SN), Inferior Temporal (IT), and "
        "Inferior Nasal (IN) quadrants. The complete pipeline is deployed in a full-stack React, Flask, "
        "PyTorch, OpenCV, and SQLite web application."
    )

    # 3. Keywords
    add_body(
        doc,
        "Diabetic Retinopathy, Deep Learning, ResNet-18, Five-Class Severity Grading, Class-Weighted "
        "Cross-Entropy, Grad-CAM, Explainable AI, Anatomical Quadrant Analysis, IDRiD, Retinal Fundus Images.",
        bold_prefix="Keywords—",
    )

    # 4. Introduction
    add_heading_1(doc, "I. Introduction")
    add_body(
        doc,
        "Diabetes mellitus affects hundreds of millions of adults globally, with projections indicating "
        "continued growth through 2045 [10], [11], [14]. In India, national epidemiological surveys report "
        "substantial diabetes prevalence and a corresponding burden of sight-threatening retinal "
        "complications [12], [13]. Diabetic Retinopathy (DR) develops when chronic hyperglycemia damages "
        "retinal microvasculature, progressing from microaneurysms and intraretinal hemorrhages to "
        "venous beading, intraretinal microvascular abnormalities (IRMA), and pathological neovascularization [3], [4]."
    )
    add_body(
        doc,
        "Early detection and accurate staging according to the five-level International Clinical Diabetic "
        "Retinopathy (ICDR) scale (Grades 0–4) are critical for timely ophthalmological intervention [3]. "
        "However, manual grading of high-resolution fundus photographs requires trained specialists and "
        "is susceptible to inter-observer variability. While Convolutional Neural Networks (CNNs) have "
        "demonstrated strong potential in automated retinal screening [2], clinical adoption remains "
        "constrained by three practical challenges: (i) severe class imbalance in clinical datasets such as "
        "IDRiD [1], (ii) lack of spatially interpretable explanations for model predictions [8], and "
        "(iii) absence of anatomically grounded localization relative to the optic disc and macula."
    )
    add_body(
        doc,
        "To address these gaps, this work designs and implements an integrated five-class DR grading and "
        "Explainable AI (XAI) web platform. Our primary contributions are: (1) five-class ICDR severity "
        "grading using a fine-tuned ResNet-18 architecture; (2) empirical comparison of standard vs. "
        "class-weighted cross-entropy loss on held-out IDRiD test patients; (3) real-time Grad-CAM "
        "heatmap generation on layer4; (4) automated optic disc localization for Left (OS) vs. Right (OD) "
        "eye orientation and ST/SN/IT/IN quadrant energy quantification; and (5) a full-stack React and "
        "Flask clinical research dashboard with SQLite prediction history."
    )

    # 5. Literature Review
    add_heading_1(doc, "II. Literature Review")
    add_heading_2(doc, "A. Foundations and Background")
    add_body(
        doc,
        "Standardized clinical DR grading builds upon the Early Treatment Diabetic Retinopathy Study "
        "(ETDRS) Airlie House classification [4] and the American Academy of Ophthalmology Preferred "
        "Practice Pattern [3], which define five progressive stages from No DR (Grade 0) to Proliferative DR "
        "(Grade 4). To benchmark automated algorithms on Indian clinical populations, Porwal et al. [1] "
        "introduced the Indian Diabetic Retinopathy Image Dataset (IDRiD), providing 516 high-resolution "
        "(4288×2848) fundus photographs with expert five-class disease grading labels."
    )

    add_heading_2(doc, "B. Existing Deep Learning Approaches")
    add_body(
        doc,
        "Deep CNNs have been widely investigated for DR screening and grading. Li et al. [2] conducted a "
        "comprehensive diagnostic assessment of deep learning algorithms for DR screening, demonstrating "
        "strong sensitivity on large-scale fundus cohorts while noting sensitivity drops on early lesions. "
        "Al-Antary and Arafa [5] proposed a Multi-Scale Attention Network (MSA-Net) to capture both "
        "fine microaneurysms and global retinal context for multi-class DR classification. To tackle "
        "class imbalance, Saini and Susan [6] investigated deep learning strategies for multi-class "
        "imbalanced DR datasets, showing that loss re-weighting and resampling substantially improve "
        "minority-grade recall. Islam et al. [9] applied supervised contrastive learning to improve "
        "feature separability across the five DR severity levels."
    )

    add_heading_2(doc, "C. Explainable AI in Medical Image Classification")
    add_body(
        doc,
        "Black-box CNN predictions face resistance in clinical ophthalmology. Niu et al. [8] explored "
        "explainable DR detection combined with retinal image generation to highlight pathological regions "
        "supporting model decisions. Guo et al. [7] developed a deep multi-scale framework for explicit "
        "DR lesion segmentation, underscoring the clinical value of localizing hemorrhages, exudates, and "
        "neovascularization rather than reporting a single global label."
    )

    add_table(
        doc,
        "TABLE I. LITERATURE COMPARISON OF EXISTING DIABETIC RETINOPATHY RESEARCH",
        ["Ref", "Authors & Year", "Architecture / Method", "Dataset", "Reported Focus / Result", "Limitation / Gap"],
        [
            ["[1]", "Porwal et al. (2018)", "IDRiD Benchmark", "IDRiD (516 imgs)", "5-class DR + pixel lesion masks", "Severe class imbalance (Grade 1 ~4.8%)"],
            ["[2]", "Li et al. (2019)", "Deep CNN Assessment", "Multi-center fundus", "High screening AUC for referable DR", "Limited per-quadrant explainability"],
            ["[5]", "Al-Antary & Arafa (2021)", "Multi-Scale Attention (MSA-Net)", "APTOS / EyePACS", "Improved multi-class grading via attention", "No optic-disc-anchored quadrant mapping"],
            ["[6]", "Saini & Susan (2022)", "Imbalanced Multi-Class CNN", "Imbalanced DR sets", "Boosted minority-class F1 via weighting", "Lacks integrated Grad-CAM + clinical UI"],
            ["[7]", "Guo et al. (2023)", "Multi-Scale Segmentation", "IDRiD / DDR", "Accurate lesion segmentation masks", "Requires pixel-level mask supervision"],
            ["[8]", "Niu et al. (2022)", "Explainable DR + Generation", "Fundus datasets", "Visual lesion explanations for DR", "Does not quantify ST/SN/IT/IN energy"],
            ["[9]", "Islam et al. (2022)", "Supervised Contrastive CNN", "APTOS / Messidor", "Strong 5-class embedding separation", "No anatomical laterality (OS/OD) audit"],
        ],
    )

    add_heading_2(doc, "D. Research Gap")
    add_body(
        doc,
        "While prior studies address either five-class grading [5], [9], class imbalance [6], or visual "
        "explainability [7], [8] in isolation, few lightweight systems unify (1) five-class severity grading, "
        "(2) controlled comparison of standard vs. class-weighted cross-entropy, (3) Grad-CAM localization, "
        "and (4) optic-disc-anchored anatomical quadrant energy analysis (ST, SN, IT, IN) inside a "
        "deployable clinical web interface."
    )

    # 6. Problem Statement
    add_heading_1(doc, "III. Problem Statement")
    add_body(
        doc,
        "Given a color retinal fundus photograph, the problem is to automatically classify the eye into "
        "one of five ICDR severity grades (0–4) under severe training class imbalance, while simultaneously "
        "generating spatial Grad-CAM explanations and anatomically oriented quadrant activation profiles "
        "(ST, SN, IT, IN) in an interactive, reproducible web application."
    )

    # 7. Objectives of the Work
    add_heading_1(doc, "IV. Objectives of the Work")
    add_bullet(doc, "Implement a validated OpenCV image preprocessing and quality-audit pipeline for retinal fundus photographs.")
    add_bullet(doc, "Train and evaluate a 5-class ResNet-18 classifier on the IDRiD dataset under both standard and class-weighted cross-entropy.")
    add_bullet(doc, "Integrate Grad-CAM on ResNet-18 layer4 to highlight pathological regions driving each prediction.")
    add_bullet(doc, "Develop an anatomical quadrant analysis module (OS/OD detection and ST/SN/IT/IN energy & entropy).")
    add_bullet(doc, "Deliver a full-stack React, Flask, Chart.js, and SQLite web application with persistent prediction history.")

    # 8. Proposed Methodology and System Architecture
    add_heading_1(doc, "V. Proposed Methodology and System Architecture")
    add_heading_2(doc, "A. System Overview")
    add_body(
        doc,
        "Fig. 1 illustrates the eight-stage end-to-end architecture: (1) Fundus Image Input, (2) OpenCV "
        "Image Preprocessing & Quality Audit, (3) ResNet-18 Feature Extraction, (4) Five-Class DR "
        "Classification, (5) Grad-CAM Explainability, (6) Anatomical Quadrant Analysis, (7) Prediction & "
        "Confidence Summary Generation, and (8) React/Chart.js Dashboard with SQLite persistence."
    )
    add_figure(doc, FIG_DIR / "fig1_system_architecture.png", "Fig. 1. Proposed end-to-end system architecture for DR severity grading and explainable AI.", 6.4)

    add_heading_2(doc, "B. Dataset Description")
    add_body(
        doc,
        "The system is developed and evaluated on the official IDRiD dataset [1] (516 images at 4288×2848 "
        "pixels, 50-degree FOV). An integrity audit confirmed 0 corrupt files and 0 duplicate patient IDs. "
        "The 413 training images were partitioned using an 80/20 stratified split (seed=42) into 330 "
        "training and 83 validation images, while all 103 official test images remained strictly held out."
    )
    add_figure(doc, FIG_DIR / "fig2_dataset_samples.png", "Fig. 2. Representative IDRiD held-out test samples across ICDR Grades 0–4.", 6.4)
    add_table(
        doc,
        "TABLE II. IDRID DATASET DISTRIBUTION ACROSS STRATIFIED SPLITS",
        ["Severity Grade", "Clinical Label", "Training (330)", "Validation (83)", "Held-Out Test (103)"],
        [
            ["Grade 0", "No DR", "107 (32.4%)", "27 (32.5%)", "34 (33.0%)"],
            ["Grade 1", "Mild NPDR", "16 (4.8%)", "4 (4.8%)", "5 (4.9%)"],
            ["Grade 2", "Moderate NPDR", "109 (33.0%)", "27 (32.5%)", "32 (31.1%)"],
            ["Grade 3", "Severe NPDR", "59 (17.9%)", "15 (18.1%)", "19 (18.4%)"],
            ["Grade 4", "Proliferative DR", "39 (11.8%)", "10 (12.0%)", "13 (12.6%)"],
        ],
    )

    add_heading_2(doc, "C. Image Preprocessing")
    add_body(
        doc,
        "Uploaded images undergo format/dimension validation, OpenCV retinal ROI segmentation (gray > 15 "
        "to separate the illuminated retina from the circular camera aperture), exposure auditing, resizing "
        "to 224×224, optional CLAHE contrast enhancement for visual inspection, and ImageNet normalization "
        "(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])."
    )
    add_figure(doc, FIG_DIR / "fig3_preprocessing_workflow.png", "Fig. 3. OpenCV preprocessing and quality-audit workflow on an IDRiD sample.", 6.4)

    add_heading_2(doc, "D. Deep Learning Model Architecture & Five-Class Classification")
    add_body(
        doc,
        "We adopt an ImageNet-pretrained ResNet-18 backbone, replacing the final 512-dimensional fully "
        "connected layer with Linear(512, 5) followed by softmax to output probabilities across Grades 0–4 "
        "(Fig. 4). Training used AdamW (lr=1e-4, weight decay=1e-4), batch size 16, 5 epochs, and "
        "horizontal flip / ±10° rotation augmentations."
    )
    add_figure(doc, FIG_DIR / "fig4_model_architecture.png", "Fig. 4. Adapted ResNet-18 architecture for five-class DR severity grading.", 6.4)

    add_heading_2(doc, "E. Class-Weighted Training")
    add_body(
        doc,
        "To counter the 4.8% Mild NPDR and 11.8% PDR minority representation, balanced class weights "
        "[0.617, 4.125, 0.606, 1.119, 1.692] were computed from the 330-image training split and applied "
        "to CrossEntropyLoss, penalizing minority-class misclassifications more strongly than standard CE."
    )

    add_heading_2(doc, "F. Grad-CAM Explainability & Anatomical Quadrant Analysis")
    add_body(
        doc,
        "Grad-CAM hooks into ResNet-18 layer4[-1] (512 channels, 7×7 spatial grid), global-average-pools "
        "target-class gradients, applies ReLU, upsamples to 224×224, and masks out the black aperture. "
        "The quadrant module then locates the optic disc (OD) via smoothed red-green reflectance inside an "
        "eroded retinal mask. Because the OD is strictly nasal, OD placement on the left indicates Left Eye "
        "(OS) and on the right indicates Right Eye (OD), mapping activation energy into Superior Temporal "
        "(ST), Superior Nasal (SN), Inferior Temporal (IT), and Inferior Nasal (IN) quadrants alongside "
        "normalized Shannon entropy."
    )

    # 9. Implementation
    add_heading_1(doc, "VI. Implementation")
    add_table(
        doc,
        "TABLE III. SOFTWARE AND HARDWARE REQUIREMENTS",
        ["Component", "Specification / Stack"],
        [
            ["Deep Learning & Vision", "Python 3.11, PyTorch 2.14.1, Torchvision 0.29.1, OpenCV 5.1.0, Pillow"],
            ["Backend API & Database", "Flask 3.1.3, Flask-CORS, SQLite (predictions.db)"],
            ["Frontend & Visualization", "React 18, Vite 6, Chart.js 4.4, Lucide Icons, Modern CSS"],
            ["Training Environment", "Google Colab GPU (AMP float16, 5 epochs); Local CPU inference supported"],
        ],
    )
    add_table(
        doc,
        "TABLE IV. MODEL TRAINING CONFIGURATION",
        ["Hyperparameter", "Baseline Model", "Class-Weighted Model"],
        [
            ["Backbone & Head", "ResNet-18 (512 -> 5)", "ResNet-18 (512 -> 5)"],
            ["Loss Function", "Standard CrossEntropyLoss", "Weighted CrossEntropyLoss"],
            ["Class Weights", "Uniform [1, 1, 1, 1, 1]", "[0.617, 4.125, 0.606, 1.119, 1.692]"],
            ["Optimizer / LR / Epochs", "AdamW / 1e-4 / 5 Epochs", "AdamW / 1e-4 / 5 Epochs"],
        ],
    )
    if (FIG_DIR / "fig8_ui_prediction.png").exists():
        add_figure(doc, FIG_DIR / "fig8_ui_prediction.png", "Fig. 8. Implemented React & Flask clinical prediction dashboard.", 6.4)
    else:
        add_body(doc, "[Fig. 8: User Interface screenshot — pending capture]", bold_prefix="Note: ")

    # 10. Experimental Setup, Results and Discussion
    add_heading_1(doc, "VII. Experimental Setup, Results and Discussion")
    add_body(
        doc,
        "All quantitative benchmarks below reflect the preserved evaluation on the 103 unseen IDRiD test "
        "patients. Fig. 5 compares validation trajectories and held-out test metrics between Standard and "
        "Class-Weighted Cross-Entropy."
    )
    add_figure(doc, FIG_DIR / "fig5_classification_comparison.png", "Fig. 5. Five-class validation curves and held-out test comparison (103 IDRiD images).", 6.4)

    add_table(
        doc,
        "TABLE V. STANDARD VS. CLASS-WEIGHTED MODEL COMPARISON (103 HELD-OUT TEST IMAGES)",
        ["Metric", "Standard Model (Baseline)", "Class-Weighted Model"],
        [
            ["Accuracy (%)", "47.57%", "54.37%"],
            ["Quadratic Weighted Kappa (QWK)", "0.5457", "0.6734"],
            ["Macro Precision / Recall / F1", "0.3616 / 0.3638 / 0.3489", "0.5375 / 0.4277 / 0.4218"],
            ["Severe NPDR (Grade 3) Recall", "57.9%", "73.7%"],
            ["Proliferative DR (Grade 4) Precision", "33.3%", "100.0%"],
            ["Mild NPDR (Grade 1) F1", "0.000", "0.000"],
        ],
    )

    add_table(
        doc,
        "TABLE VI. PER-CLASS TEST PERFORMANCE (CLASS-WEIGHTED RESNET-18, N=103)",
        ["DR Grade", "Precision", "Recall", "F1-Score", "Support"],
        [
            ["Grade 0: No DR", "0.722", "0.765", "0.743", "34"],
            ["Grade 1: Mild NPDR", "0.000", "0.000", "0.000", "5"],
            ["Grade 2: Moderate NPDR", "0.565", "0.406", "0.473", "32"],
            ["Grade 3: Severe NPDR", "0.400", "0.737", "0.519", "19"],
            ["Grade 4: Proliferative DR", "1.000", "0.231", "0.375", "13"],
        ],
    )

    add_table(
        doc,
        "TABLE VII. HELD-OUT TEST CONFUSION MATRIX (CLASS-WEIGHTED RESNET-18)",
        ["True \\ Pred", "Pred 0", "Pred 1", "Pred 2", "Pred 3", "Pred 4"],
        [
            ["True 0 (34)", "26", "4", "2", "2", "0"],
            ["True 1 (5)", "4", "0", "0", "1", "0"],
            ["True 2 (32)", "3", "2", "13", "14", "0"],
            ["True 3 (19)", "2", "0", "3", "14", "0"],
            ["True 4 (13)", "1", "0", "5", "4", "3"],
        ],
    )

    add_heading_2(doc, "A. Grad-CAM & Anatomical Quadrant Results")
    add_body(
        doc,
        "Figs. 6 and 7 present live Grad-CAM overlays and anatomical quadrant partitions generated by our "
        "implemented backend on held-out IDRiD test samples. In Grade 3 and Grade 4 eyes, activation "
        "concentrates over hemorrhages and exudates while ignoring the circular black aperture."
    )
    add_figure(doc, FIG_DIR / "fig6_gradcam_visualization.png", "Fig. 6. Live Grad-CAM heatmap overlays across IDRiD test samples.", 6.4)
    add_figure(doc, FIG_DIR / "fig7_quadrant_analysis.png", "Fig. 7. Optic-disc-anchored anatomical quadrant energy (ST, SN, IT, IN) and entropy.", 6.4)

    add_heading_2(doc, "B. Discussion, Limitations and Responsible Use")
    add_body(
        doc,
        "Class weighting substantially improved clinically critical severe-disease metrics (+15.8% Severe NPDR "
        "recall, +0.1277 QWK, 100% PDR precision). However, Mild NPDR (Grade 1) achieved 0.000 test F1 "
        "because solitary microaneurysms (10–30 µm) are attenuated when downsampling 4288×2848 images to "
        "224×224, compounded by only 5 Grade 1 test samples. This prototype has not undergone prospective "
        "clinical validation and must not replace certified ophthalmological diagnosis."
    )
    add_table(
        doc,
        "TABLE VIII. IDENTIFIED LIMITATIONS AND FUTURE ENHANCEMENTS",
        ["Limitation", "Root Cause", "Planned Future Enhancement"],
        [
            ["Low Mild NPDR (Grade 1) Recall", "224x224 downsampling erases 10–30 µm microaneurysms", "High-res tiling (512x512+) & focal/ordinal loss"],
            ["Single-Center Dataset Scope", "IDRiD represents one Indian clinical center", "Cross-dataset validation (APTOS, Messidor-2, DDR)"],
            ["Activation != Lesion Mask", "Grad-CAM provides coarse 7x7 spatial saliency", "Multi-task lesion segmentation + grading"],
        ],
    )

    # 11. Conclusion and Future Work
    add_heading_1(doc, "VIII. Conclusion and Future Work")
    add_body(
        doc,
        "We presented an explainable five-class Diabetic Retinopathy severity grading system combining "
        "ResNet-18, class-weighted cross-entropy, Grad-CAM, and optic-disc-anchored anatomical quadrant "
        "analysis inside a working React/Flask/SQLite web application. Future work will incorporate "
        "higher-resolution patch-based microaneurysm detection and multi-center external validation."
    )

    # 12. References
    add_heading_1(doc, "References")
    refs = [
        "[1] P. Porwal et al., “Indian Diabetic Retinopathy Image Dataset (IDRiD): A Database for Diabetic Retinopathy Screening Research,” Data, vol. 3, no. 3, p. 25, Jul. 2018. doi: 10.3390/data3030025.",
        "[2] T. Li, Y. Gao, K. Wang, S. Guo, H. Liu, and H. Kang, “Diagnostic assessment of deep learning algorithms for diabetic retinopathy screening,” Information Sciences, vol. 501, pp. 511–522, Oct. 2019. doi: 10.1016/j.ins.2019.06.011.",
        "[3] C. J. Flaxel et al., “Diabetic Retinopathy Preferred Practice Pattern®,” Ophthalmology, vol. 127, no. 1, pp. P66–P145, Jan. 2020. doi: 10.1016/j.ophtha.2019.09.025.",
        "[4] Early Treatment Diabetic Retinopathy Study Research Group, “Grading diabetic retinopathy from stereoscopic color fundus photographs—an extension of the modified Airlie House classification: ETDRS report number 10,” Ophthalmology, vol. 98, no. 5, pp. 786–806, May 1991. doi: 10.1016/S0161-6420(13)38012-9.",
        "[5] M. T. Al-Antary and Y. Arafa, “Multi-Scale Attention Network for Diabetic Retinopathy Classification,” IEEE Access, vol. 9, pp. 54183–54196, Mar. 2021. doi: 10.1109/ACCESS.2021.3070685.",
        "[6] M. Saini and S. Susan, “Diabetic retinopathy screening using deep learning for multi-class imbalanced datasets,” Computers in Biology and Medicine, vol. 149, p. 105989, Oct. 2022. doi: 10.1016/j.compbiomed.2022.105989.",
        "[7] T. Guo, J. Yang, and Q. Yu, “Diabetic retinopathy lesion segmentation using deep multi-scale framework,” Biomedical Signal Processing and Control, vol. 86, Part A, p. 105050, Aug. 2023. doi: 10.1016/j.bspc.2023.105050.",
        "[8] Y. Niu, L. Gu, Y. Zhao, and F. Lu, “Explainable Diabetic Retinopathy Detection and Retinal Image Generation,” IEEE Journal of Biomedical and Health Informatics, vol. 26, no. 1, pp. 44–55, Jan. 2022. doi: 10.1109/JBHI.2021.3110593.",
        "[9] M. R. Islam et al., “Applying supervised contrastive learning for the detection of diabetic retinopathy and its severity levels from fundus images,” Computers in Biology and Medicine, vol. 146, p. 105602, Jul. 2022. doi: 10.1016/j.compbiomed.2022.105602.",
        "[10] Z. L. Teo et al., “Global Prevalence of Diabetic Retinopathy and Projection of Burden through 2045: Systematic Review and Meta-analysis,” Ophthalmology, vol. 128, no. 11, pp. 1580–1591, Nov. 2021. doi: 10.1016/j.ophtha.2021.04.012.",
        "[11] International Diabetes Federation, IDF Diabetes Atlas, 10th ed. Brussels, Belgium: IDF, 2021. https://diabetesatlas.org/",
        "[12] R. M. Anjana et al., “Metabolic non-communicable disease health report in India: the ICMR-INDIAB national cross-sectional study (ICMR-INDIAB-17),” The Lancet Diabetes & Endocrinology, vol. 11, no. 7, pp. 474–489, Jul. 2023. doi: 10.1016/S2213-8587(23)00119-5.",
        "[13] Ministry of Health and Family Welfare (MoHFW), Government of India, and AIIMS New Delhi, “National Diabetes and Diabetic Retinopathy Survey (2015–2019) Report,” Oct. 2019. https://npcbvi.gov.in/",
        "[14] S. Wild, G. Roglic, A. Green, R. Sicree, and H. King, “Global Prevalence of Diabetes: Estimates for the year 2000 and projections for 2030,” Diabetes Care, vol. 27, no. 5, pp. 1047–1053, May 2004. doi: 10.2337/diacare.27.5.1047.",
    ]
    for ref in refs:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p.paragraph_format.left_indent = Inches(0.25)
        p.paragraph_format.first_line_indent = Inches(-0.25)
        p.paragraph_format.space_after = Pt(3)
        r = p.add_run(ref)
        r.font.name = "Times New Roman"
        r.font.size = Pt(9)

    doc.save(str(OUT_DOCX))
    print("Saved IEEE conference paper DOCX:", OUT_DOCX)


if __name__ == "__main__":
    build_paper()
