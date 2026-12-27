import React from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

const DR_STAGES = [
  {
    grade: 0,
    title: "Grade 0: No Diabetic Retinopathy",
    risk: "Low Risk",
    criteria: "Healthy retina with no observable microaneurysms, hemorrhages, or exudates.",
    action: "Routine annual diabetic retinal screening recommended.",
  },
  {
    grade: 1,
    title: "Grade 1: Mild Non-Proliferative DR (NPDR)",
    risk: "Low-Moderate Risk",
    criteria: "Presence of microaneurysms only (10-30 microns in diameter).",
    action: "Repeat fundus examination in 6-12 months; maintain glycemic and blood pressure control.",
  },
  {
    grade: 2,
    title: "Grade 2: Moderate Non-Proliferative DR (NPDR)",
    risk: "Moderate Risk",
    criteria: "More than microaneurysms (dot/blot hemorrhages, hard exudates, cotton-wool spots), less than Severe NPDR.",
    action: "Ophthalmology referral within 3-6 months for closer clinical monitoring.",
  },
  {
    grade: 3,
    title: "Grade 3: Severe Non-Proliferative DR (NPDR)",
    risk: "High Risk",
    criteria: "Extensive intraretinal hemorrhages in 4 quadrants, venous beading in 2+ quadrants, or prominent IRMA in 1+ quadrant (ETDRS 4-2-1 rule).",
    action: "Prompt ophthalmologist evaluation (within 2-4 weeks) due to high progression risk.",
  },
  {
    grade: 4,
    title: "Grade 4: Proliferative Diabetic Retinopathy (PDR)",
    risk: "Critical Risk",
    criteria: "Neovascularization of the disc (NVD) or elsewhere (NVE), and/or vitreous or preretinal hemorrhage.",
    action: "Urgent specialist ophthalmology referral for potential pan-retinal photocoagulation or anti-VEGF therapy.",
  },
];

export default function AboutPage({ onNavigate }) {
  return (
    <div>
      <section className="page-banner">
        <div className="container">
          <span className="eyebrow">Clinical Background</span>
          <h1>About Diabetic Retinopathy & Project Scope</h1>
          <p>
            Understanding retinal microvascular pathology, the five ICDR severity stages, and how
            explainable deep learning supports clinical screening workflows.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="split-grid">
            <div className="panel">
              <h2 style={{ fontSize: "1.3rem", marginBottom: 12 }}>What is Diabetic Retinopathy?</h2>
              <p style={{ fontSize: "0.92rem", color: "var(--text-secondary)", marginBottom: 12 }}>
                Diabetic Retinopathy (DR) is a microvascular complication of diabetes mellitus and
                one of the leading causes of preventable blindness globally. Prolonged elevated blood
                glucose weakens retinal capillary walls, causing fluid leakage, microaneurysms,
                hemorrhages, and abnormal blood vessel growth.
              </p>
              <h3 style={{ fontSize: "1rem", marginTop: 18, marginBottom: 8 }}>Causes & Symptoms</h3>
              <ul style={{ paddingLeft: 18, fontSize: "0.9rem", color: "var(--text-secondary)", display: "flex", flexDirection: "column", gap: 6 }}>
                <li><strong>Primary Causes:</strong> Chronic hyperglycemia, hypertension, dyslipidemia, and long duration of diabetes.</li>
                <li><strong>Early Stages:</strong> Often completely asymptomatic, underscoring the need for routine fundus screening.</li>
                <li><strong>Advanced Symptoms:</strong> Floaters, blurred or fluctuating vision, impaired color perception, dark spots, or sudden vision loss.</li>
              </ul>
            </div>

            <div className="panel-sage">
              <h2 style={{ fontSize: "1.3rem", marginBottom: 12 }}>Challenges in Traditional Screening</h2>
              <ul style={{ paddingLeft: 18, fontSize: "0.9rem", color: "var(--charcoal)", display: "flex", flexDirection: "column", gap: 10 }}>
                <li>
                  <strong>Specialist Shortage:</strong> Limited availability of trained retinal
                  specialists relative to the growing diabetic population, especially in rural clinics.
                </li>
                <li>
                  <strong>Inter-Observer Variability:</strong> Manual grading across subtle
                  borderline stages (e.g., Moderate vs Severe NPDR) can vary between reviewers.
                </li>
                <li>
                  <strong>Time-Intensive Inspection:</strong> Reviewing high-resolution fundus
                  photographs manually slows large-scale screening camps.
                </li>
              </ul>
              <div style={{ marginTop: 20 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate("detection")}>
                  Try Fundus Analysis
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5 DR Grades */}
      <section className="section section-white">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">ICDR Classification Standard</span>
            <h2>Five Stages of Diabetic Retinopathy</h2>
            <p>
              Our ResNet-18 classifier grades retinal fundus images according to the International
              Clinical Diabetic Retinopathy (ICDR) five-level severity scale.
            </p>
          </div>

          <div className="editorial-list">
            {DR_STAGES.map((stage) => (
              <div className="editorial-row" key={stage.grade}>
                <span className={`severity-badge grade-${stage.grade}`}>Grade {stage.grade}</span>
                <div>
                  <h3>{stage.title}</h3>
                  <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{stage.risk}</span>
                </div>
                <div>
                  <p style={{ marginBottom: 6 }}>
                    <strong>Clinical Criteria:</strong> {stage.criteria}
                  </p>
                  <p style={{ fontSize: "0.86rem", color: "var(--forest)" }}>
                    <strong>Recommended Follow-up:</strong> {stage.action}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Importance of Early Detection & How DL Assists */}
      <section className="section">
        <div className="container">
          <div className="split-grid">
            <div className="panel">
              <h2 style={{ fontSize: "1.25rem", marginBottom: 10 }}>How Deep Learning Assists Screening</h2>
              <p style={{ fontSize: "0.92rem", color: "var(--text-secondary)", marginBottom: 12 }}>
                Convolutional Neural Networks (ResNet-18) learn hierarchical visual features—from
                microvascular textures in early layers to lesion patterns in deeper layers—enabling
                consistent, rapid triage support.
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: "0.88rem", color: "var(--charcoal)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <CheckCircle2 size={16} color="#315C48" />
                  <span>Consistent 5-class probability output across every scan</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <CheckCircle2 size={16} color="#315C48" />
                  <span>Grad-CAM heatmaps highlight the exact regions driving the grade</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <CheckCircle2 size={16} color="#315C48" />
                  <span>Quadrant energy breakdown supports ETDRS 4-2-1 clinical verification</span>
                </div>
              </div>
            </div>

            <div className="alert alert-warning" style={{ padding: 24, borderRadius: "var(--radius-md)" }}>
              <AlertTriangle size={22} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <h3 style={{ fontSize: "1.05rem", marginBottom: 6 }}>Known Research Limitation</h3>
                <p style={{ fontSize: "0.88rem", lineHeight: 1.55 }}>
                  On the IDRiD held-out test set, Grade 1 (Mild NPDR) detection remains a known
                  limitation (0.000 test F1) because solitary microaneurysms (10–30 microns) are
                  attenuated when downsampling 4288x2848 images to 224x224, compounded by low Grade 1
                  prevalence (4.9% of test images). This tool is an academic research prototype and
                  not a certified medical diagnosis system.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
