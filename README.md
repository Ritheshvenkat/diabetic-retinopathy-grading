# Explainable Quadrant-Aware Diabetic Retinopathy Grading Using Retinal Fundus Images and Probabilistic ETDRS 4-2-1 Reasoning

A full-stack academic AI healthcare research web application for **5-class Diabetic Retinopathy (DR) severity grading** on retinal fundus photographs. It combines a **PyTorch ResNet-18** deep learning classifier, **Grad-CAM** visual explainability, **optic-disc-anchored anatomical quadrant analysis (ST, SN, IT, IN)** with **Shannon entropy**, **JWT-authenticated MySQL persistence**, and a **React 18 + Chart.js** web interface.

> **Academic Disclaimer:** This project is an academic research prototype developed for educational and research purposes at BMS Institute of Technology and Management (Dept. of CSE). It is **not** a certified medical diagnostic system.

---

## 1. Project Overview
Diabetic Retinopathy (DR) is graded on the 5-level **International Clinical Diabetic Retinopathy (ICDR)** scale:
- **Grade 0:** No DR (Healthy retina)
- **Grade 1:** Mild NPDR (Microaneurysms only, 10–30 µm)
- **Grade 2:** Moderate NPDR (Dot/blot hemorrhages, hard exudates, cotton-wool spots)
- **Grade 3:** Severe NPDR (4-2-1 rule: extensive hemorrhages, venous beading, IRMA)
- **Grade 4:** Proliferative DR (Neovascularization of the disc/elsewhere, vitreous/preretinal hemorrhage)

## 2. Problem Statement
1. **Class Imbalance:** Clinical datasets like IDRiD are heavily imbalanced (e.g., 4.85% Mild NPDR), causing unweighted CNNs to miss severe minority grades.
2. **Black-Box Opacity:** Standard classifiers output a grade without linking predictions to eye laterality (OS/OD) or ETDRS quadrant spread.
3. **Missing Input Gatekeeping:** Unvalidated, dark, or corrupt uploads can produce misleading predictions without automated ROI/exposure checks.

## 3. Project Objectives
- **O1:** Benchmark a Class-Weighted ResNet-18 against a Baseline ResNet-18 on IDRiD (516 images) using Quadratic Weighted Kappa (QWK) and per-class metrics.
- **O2:** Implement Grad-CAM visual attribution on ResNet-18 `layer4[-1]` masked to the illuminated retinal aperture.
- **O3:** Localize the optic disc (OS vs. OD) and partition Grad-CAM energy into `ST`, `SN`, `IT`, and `IN` quadrants with normalized Shannon entropy aligned to ETDRS 4-2-1 reasoning.
- **O4:** Deliver a full-stack Flask + MySQL + React 18 web application with JWT authentication, PDF report export, and automated integration tests.

## 4. System Architecture
Four-layer Client–Server architecture:
- **Presentation Layer (`frontend/`):** React 18, Vite 6 (`/api` proxy), Chart.js 4, Lucide Icons, and `jsPDF` clinical report export.
- **Application & Security Layer (`backend/app.py`, `auth.py`):** Python Flask REST API with `bcrypt` password hashing (12 rounds) and HS256 JWT tokens.
- **ML & XAI Processing Layer (`preprocessing.py`, `model_engine.py`, `gradcam.py`, `quadrant_analysis.py`, `explainability.py`):** OpenCV ROI/exposure audit, LAB CLAHE preview, PyTorch ResNet-18 inference, `layer4[-1]` Grad-CAM, and OS/OD quadrant energy + Shannon entropy.
- **Data Layer (`db_config.py`, `models.py`, `database.py`):** MySQL via SQLAlchemy ORM (`users`, `analysis_history`, `analysis_results`) plus local `.pth` checkpoints and `data/outputs/` PNGs.

## 5. Technologies Used
- **Backend & ML:** Python 3.11+, PyTorch, Torchvision, Flask, Flask-CORS, OpenCV (`opencv-python-headless`), Pillow, NumPy, Pandas, scikit-learn, Matplotlib.
- **Database & Auth:** MySQL 8.0, SQLAlchemy 2.0+, PyMySQL, `bcrypt`, `PyJWT`, `python-dotenv`.
- **Frontend:** React 18, Vite 6, Chart.js 4, `react-chartjs-2`, `jspdf`, Lucide React.

## 6. Dataset Information (IDRiD)
- **Dataset:** Indian Diabetic Retinopathy Image Dataset (IDRiD), **516** macula-centered fundus photographs (`4288x2848` RGB JPEG).
- **Split:** 413 official training images (split 80/20 stratified with `random_state=42` into **330 Training** and **83 Validation**) + **103 Held-Out Test** images.
- **Class Weights:** Inverse-frequency balanced weights `[0.617, 4.125, 0.606, 1.119, 1.692]` for Grades 0–4.

## 7. Model Architecture (ResNet-18)
- ImageNet-pretrained `resnet18` (~11.18M parameters) with the final fully connected layer adapted via `nn.Linear(512, 5)`.
- Trained for 5 epochs (`AdamW`, `lr=1e-4`, `weight_decay=1e-4`, batch size 16, AMP `float16`) at `224x224` input resolution.

## 8. Explainability Using Grad-CAM
- Forward and full backward hooks on `model.layer4[-1]` (`7x7x512` feature maps) compute channel-wise gradient weights (`GAP`), ReLU-rectified spatial heatmaps, bicubic upsampling to `224x224`, retinal aperture masking (`gray > 12`), and JET colormap blending (`0.58` original / `0.42` heatmap).

## 9. Quadrant-Based Analysis & ETDRS 4-2-1 Reasoning
- Erodes the retinal ROI mask (`21x21` elliptical kernel) and applies a `25x25` Gaussian blur to `0.6*R + 0.4*G` reflectance to locate the optic disc.
- Since the optic disc is anatomically nasal, `od_x < W/2` infers **Left Eye (OS)** and `od_x >= W/2` infers **Right Eye (OD)**.
- Partitions Grad-CAM energy into **Superior Temporal (ST)**, **Superior Nasal (SN)**, **Inferior Temporal (IT)**, and **Inferior Nasal (IN)** percentages and computes normalized **Shannon entropy** $H \in [0, 1]$ to distinguish focal vs. pan-retinal spread aligned with ETDRS 4-2-1 principles.

## 10. Installation & Execution

### Backend Setup
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env   # Configure JWT_SECRET_KEY and MySQL credentials
python app.py          # Runs on http://127.0.0.1:5000
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev            # Runs on http://localhost:5173 (proxies /api to port 5000)
```

### Database Configuration
Configure `backend/.env` using `backend/.env.example`:
- `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE` (default: `diabetic_retinopathy_db`).
- `init_mysql_db()` automatically creates the database and SQLAlchemy tables (`users`, `analysis_history`, `analysis_results`) on startup.

## 11. Testing Instructions
```bash
# End-to-end Auth, JWT, PyTorch inference, and DB isolation suite (12 checks):
python tests/test_auth_and_pipeline.py

# Pipeline & API integration suite:
python tests/test_pipeline.py
```

## 12. Actual Model Evaluation Results (IDRiD Held-Out Test Set, n = 103)

| Metric | Baseline ResNet-18 (Standard CE) | Class-Weighted ResNet-18 |
| :--- | :---: | :---: |
| **Test Accuracy** | 47.57% | **54.37%** |
| **Quadratic Weighted Kappa (QWK)** | 0.5457 | **0.6734** |
| **Macro Precision / Recall / F1** | 0.3616 / 0.3638 / 0.3489 | **0.5375 / 0.4277 / 0.4218** |
| **Severe NPDR (Grade 3) Recall** | 57.9% | **73.7%** |
| **Proliferative DR (Grade 4) Precision** | 33.3% | **100.0%** |
| **Mild NPDR (Grade 1) Test F1** | 0.000 | 0.000 *(Known limitation)* |

## 13. Limitations
- **Mild NPDR (Grade 1) Sensitivity:** `0.000` test F1 due to sub-pixel attenuation of `10–30 µm` microaneurysms when downsampling `4288x2848` images to `224x224`, compounded by low Grade 1 test prevalence (`5/103`).
- **Dataset & Heuristic Scope:** Single-center IDRiD evaluation (516 images) and brightness-based optic disc heuristic; not clinically validated.

## 14. Team Members (BMSIT&M, Dept. of CSE — Division-3)
- **Pathakamuri Rithesh Venkat** — `1TE24CS202`
- **E Karthik Reddy** — `1TE24CS112`
- **Pruthvi H K** — `1TD24CS212`
- **Manikanta VC** — `1TD24CS147`
