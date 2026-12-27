import React from "react";

export default function Footer({ onNavigate }) {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <h3 style={{ fontSize: "1.05rem", marginBottom: 8 }}>
              RetinaScope — Explainable DR Detection
            </h3>
            <p style={{ fontSize: "0.86rem", color: "var(--text-secondary)", maxWidth: 420 }}>
              B.E. Computer Science & Engineering Mini-Project (BCS506), BMS Institute of
              Technology and Management, Bengaluru. Built with PyTorch ResNet-18, Grad-CAM
              explainability, and anatomical quadrant reasoning on the IDRiD dataset.
            </p>
          </div>

          <div>
            <h4 style={{ fontSize: "0.86rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--text-muted)", marginBottom: 10 }}>
              Platform
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: "0.88rem" }}>
              <a href="#home" onClick={(e) => { e.preventDefault(); onNavigate("home"); }}>Home</a>
              <a href="#about" onClick={(e) => { e.preventDefault(); onNavigate("about"); }}>About Diabetic Retinopathy</a>
              <a href="#technology" onClick={(e) => { e.preventDefault(); onNavigate("technology"); }}>Technology & Methodology</a>
              <a href="#detection" onClick={(e) => { e.preventDefault(); onNavigate("detection"); }}>Retinal Image Analysis</a>
            </div>
          </div>

          <div>
            <h4 style={{ fontSize: "0.86rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--text-muted)", marginBottom: 10 }}>
              Research & Access
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: "0.88rem" }}>
              <a href="#results" onClick={(e) => { e.preventDefault(); onNavigate("results"); }}>Results & PDF Reports</a>
              <a href="#contact" onClick={(e) => { e.preventDefault(); onNavigate("contact"); }}>Project Team & Guide</a>
              <a href="#login" onClick={(e) => { e.preventDefault(); onNavigate("login"); }}>Clinician / Researcher Sign In</a>
              <a href="#signup" onClick={(e) => { e.preventDefault(); onNavigate("signup"); }}>Create Account</a>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            Academic Research Prototype — Not intended as a standalone replacement for certified ophthalmic diagnosis.
          </span>
          <span>Dept. of CSE, BMSIT&M, Bengaluru (2026–2027)</span>
        </div>
      </div>
    </footer>
  );
}
