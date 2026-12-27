import React from "react";
import { ArrowRight, CheckCircle2, Eye, Layers, Microscope, ShieldCheck } from "lucide-react";

export default function HomePage({ benchmarksData, onNavigate }) {
  const weighted = benchmarksData?.benchmarks?.test_comparison?.weighted;

  return (
    <div>
      {/* Hero Section */}
      <section className="hero">
        <div className="container">
          <div className="hero-grid">
            <div>
              <span className="eyebrow">Clinical AI Research Platform</span>
              <h1 className="hero-title">Explainable Diabetic Retinopathy Detection</h1>
              <p className="hero-subtitle">
                An AI-assisted retinal image analysis system designed to identify and grade
                diabetic retinopathy using deep learning and quadrant-aware analysis.
              </p>

              <div className="hero-cta">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onNavigate("detection")}
                >
                  Start Analysis
                  <ArrowRight size={16} />
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => onNavigate("about")}
                >
                  Learn More
                </button>
              </div>

              <div className="hero-meta">
                <div className="hero-meta-item">
                  <strong>5 ICDR Grades</strong>
                  <span>No DR to Proliferative DR</span>
                </div>
                <div className="hero-meta-item">
                  <strong>Grad-CAM + 4-2-1</strong>
                  <span>ST, SN, IT, IN Quadrant Reasoning</span>
                </div>
                <div className="hero-meta-item">
                  <strong>{weighted ? `${weighted.qwk}` : "0.6734"} QWK</strong>
                  <span>Class-Weighted ResNet-18 (IDRiD)</span>
                </div>
              </div>
            </div>

            <figure className="hero-figure">
              <img
                src="/assets/hero_fundus.png"
                alt="Preprocessed retinal fundus photograph from the IDRiD dataset"
              />
              <figcaption>
                <span>IDRiD Retinal Fundus Sample (224x224 ROI)</span>
                <span style={{ color: "var(--forest)", fontWeight: 600 }}>ResNet-18 Input</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* 1. About the Project & 2. Understanding Diabetic Retinopathy */}
      <section className="section section-white">
        <div className="container">
          <div className="split-grid">
            <div>
              <span className="eyebrow">01 / About the Project</span>
              <h2 style={{ fontSize: "1.65rem", marginBottom: 14 }}>
                Bridging Automated Grading and Clinical Transparency
              </h2>
              <p style={{ color: "var(--text-secondary)", marginBottom: 14 }}>
                Developed as a B.E. Computer Science & Engineering mini-project at BMS Institute of
                Technology and Management, this platform evaluates retinal fundus photographs across
                the five International Clinical Diabetic Retinopathy (ICDR) severity stages.
              </p>
              <p style={{ color: "var(--text-secondary)" }}>
                Rather than acting as an opaque classifier, the pipeline pairs a class-weighted
                ResNet-18 model with Grad-CAM spatial attribution and optic-disc-anchored quadrant
                energy mapping.
              </p>
            </div>

            <div className="panel-sage">
              <span className="eyebrow">02 / Understanding Diabetic Retinopathy</span>
              <h3 style={{ fontSize: "1.25rem", marginBottom: 10 }}>
                Progressive Microvascular Retinal Damage
              </h3>
              <p style={{ fontSize: "0.92rem", color: "var(--charcoal)", marginBottom: 12 }}>
                Diabetic Retinopathy (DR) occurs when chronic hyperglycemia damages the tiny blood
                vessels nourishing the retina, leading to microaneurysms, intraretinal hemorrhages,
                hard exudates, and pathological neovascularization.
              </p>
              <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                Because early stages are often asymptomatic, patients may experience irreversible
                vision loss before noticeable visual disturbances appear.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Why Early Detection Matters & 4. Our Proposed Approach */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">03 & 04 / Clinical Rationale & Approach</span>
            <h2>Why Early Detection Matters & Our Proposed Approach</h2>
            <p>
              Timely screening prevents up to 90% of severe vision loss cases. Our architecture
              prioritizes sensitivity to sight-threatening stages and explainable spatial evidence.
            </p>
          </div>

          <div className="grid-3">
            <div className="panel">
              <Microscope size={22} color="#315C48" style={{ marginBottom: 12 }} />
              <h3 style={{ fontSize: "1.05rem", marginBottom: 8 }}>Screening Bottlenecks</h3>
              <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                Manual fundus grading by ophthalmologists is time-intensive and faces specialist
                shortages, delaying triage for high-risk Severe NPDR and Proliferative DR cases.
              </p>
            </div>

            <div className="panel">
              <ShieldCheck size={22} color="#315C48" style={{ marginBottom: 12 }} />
              <h3 style={{ fontSize: "1.05rem", marginBottom: 8 }}>Class-Weighted Training</h3>
              <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                Clinical datasets are heavily imbalanced. Inverse-frequency class weighting boosts
                Severe NPDR recall from 57.9% to 73.7% and PDR precision to 100% on IDRiD test data.
              </p>
            </div>

            <div className="panel">
              <Layers size={22} color="#C47B60" style={{ marginBottom: 12 }} />
              <h3 style={{ fontSize: "1.05rem", marginBottom: 8 }}>Quadrant-Aware XAI</h3>
              <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                Optic disc laterality (OS vs OD) anchors Grad-CAM activations into Superior/Inferior
                Temporal and Nasal quadrants, aligning AI output with ETDRS 4-2-1 clinical reasoning.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. How the System Works */}
      <section className="section section-white" id="how-it-works">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">05 / How the System Works</span>
            <h2>End-to-End Diagnostic Support Pipeline</h2>
            <p>
              Every uploaded retinal photograph passes through a deterministic 5-stage pipeline
              executed by our live PyTorch backend.
            </p>
          </div>

          <div className="editorial-list">
            <div className="editorial-row">
              <span className="editorial-step">STEP 01</span>
              <h3>Image Quality & ROI Audit</h3>
              <p>
                OpenCV validates image dimensions, segments the circular retinal aperture from black
                borders, and measures exposure and contrast before inference.
              </p>
            </div>
            <div className="editorial-row">
              <span className="editorial-step">STEP 02</span>
              <h3>Preprocessing & CLAHE</h3>
              <p>
                Images are resized to 224x224 and normalized with ImageNet statistics for ResNet-18,
                alongside a LAB-space CLAHE preview that enhances microvascular contrast.
              </p>
            </div>
            <div className="editorial-row">
              <span className="editorial-step">STEP 03</span>
              <h3>ResNet-18 5-Class Grading</h3>
              <p>
                The trained PyTorch ResNet-18 model outputs calibrated softmax probabilities across
                all five ICDR grades (0: No DR through 4: Proliferative DR).
              </p>
            </div>
            <div className="editorial-row">
              <span className="editorial-step">STEP 04</span>
              <h3>Grad-CAM & Quadrant Mapping</h3>
              <p>
                Gradients at layer4[-1] localize pathological regions, while optic disc detection
                infers eye laterality (OS/OD) and computes ST, SN, IT, IN energy shares and Shannon entropy.
              </p>
            </div>
            <div className="editorial-row">
              <span className="editorial-step">STEP 05</span>
              <h3>Clinical Report & MySQL Archive</h3>
              <p>
                Results are synthesized into a structured clinical explanation, downloadable as a PDF
                report, and stored in MySQL for authenticated researchers and clinicians.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Technology Stack & 7. Project Outcomes */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">06 & 07 / Stack & Outcomes</span>
            <h2>Technology Stack & Experimental Outcomes</h2>
            <p>
              Verified metrics from the held-out 103-image IDRiD test set comparing Baseline and
              Class-Weighted ResNet-18 models.
            </p>
          </div>

          <div className="metrics-strip" style={{ marginBottom: 32 }}>
            <div className="metric-cell">
              <div className="metric-label">IDRiD Dataset</div>
              <div className="metric-value">516</div>
              <div className="metric-sub">330 Train / 83 Val / 103 Test</div>
            </div>
            <div className="metric-cell">
              <div className="metric-label">Test Accuracy</div>
              <div className="metric-value">54.37%</div>
              <div className="metric-sub">Up from 47.57% baseline</div>
            </div>
            <div className="metric-cell">
              <div className="metric-label">Severe NPDR Recall</div>
              <div className="metric-value">73.7%</div>
              <div className="metric-sub">Up from 57.9% baseline</div>
            </div>
            <div className="metric-cell">
              <div className="metric-label">Proliferative DR Precision</div>
              <div className="metric-value">100%</div>
              <div className="metric-sub">Quadratic Weighted Kappa: 0.6734</div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-title">
              <span>Core Technology Stack</span>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => onNavigate("technology")}
              >
                Explore Methodology
              </button>
            </div>
            <div className="grid-4">
              <div>
                <strong style={{ fontSize: "0.9rem", color: "var(--forest)" }}>Deep Learning</strong>
                <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginTop: 4 }}>
                  PyTorch, Torchvision ResNet-18, Grad-CAM hooks
                </p>
              </div>
              <div>
                <strong style={{ fontSize: "0.9rem", color: "var(--forest)" }}>Computer Vision</strong>
                <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginTop: 4 }}>
                  OpenCV ROI audit, LAB CLAHE, optic disc laterality
                </p>
              </div>
              <div>
                <strong style={{ fontSize: "0.9rem", color: "var(--forest)" }}>Backend & Auth</strong>
                <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginTop: 4 }}>
                  Python Flask, SQLAlchemy, MySQL, bcrypt, JWT
                </p>
              </div>
              <div>
                <strong style={{ fontSize: "0.9rem", color: "var(--forest)" }}>Frontend & Reports</strong>
                <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginTop: 4 }}>
                  React 18, Vite, Chart.js, jsPDF clinical export
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
