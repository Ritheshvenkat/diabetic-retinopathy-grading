import React from "react";

export default function AboutProject() {
  return (
    <div>
      <div className="page-header">
        <div>
          <h2>About Project — Research Methodology & Architecture</h2>
          <p>
            Deep Learning-Based Diabetic Retinopathy Detection and Severity Grading Using Retinal Fundus Images
          </p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">1. Problem Statement & Objectives</div>
          <p style={{ fontSize: "0.9rem", color: "#334155", marginBottom: 10 }}>
            Diabetic Retinopathy (DR) is a leading cause of preventable blindness. Manual grading of
            high-resolution fundus photographs across the five International Clinical Diabetic
            Retinopathy (ICDR) stages is time-consuming and subject to inter-observer variability.
          </p>
          <ul style={{ paddingLeft: 20, fontSize: "0.88rem", color: "#475569", display: "flex", flexDirection: "column", gap: 6 }}>
            <li>Classify retinal fundus images into 5 ICDR severity grades (Grade 0 to Grade 4).</li>
            <li>Address severe class imbalance using Class-Weighted Cross-Entropy vs Standard Cross-Entropy.</li>
            <li>Provide visual transparency via Grad-CAM heatmaps on ResNet-18 layer4.</li>
            <li>Map attention energy into anatomical quadrants (ST, SN, IT, IN) using optic disc laterality.</li>
          </ul>
        </div>

        <div className="card">
          <div className="card-title">2. System Architecture & Technology Stack</div>
          <ul style={{ paddingLeft: 20, fontSize: "0.88rem", color: "#475569", display: "flex", flexDirection: "column", gap: 6 }}>
            <li><strong>Frontend:</strong> React 18, Vite, Chart.js, Modern CSS</li>
            <li><strong>Backend API:</strong> Python Flask, Flask-CORS, SQLite</li>
            <li><strong>Deep Learning:</strong> PyTorch ResNet-18 (ImageNet-pretrained, 5-class head)</li>
            <li><strong>Image Processing:</strong> OpenCV (ROI audit, CLAHE, JET colormap) & Pillow</li>
            <li><strong>Explainable AI:</strong> Grad-CAM + Anatomical Quadrant Energy & Shannon Entropy</li>
            <li><strong>Dataset:</strong> IDRiD (516 images: 330 Train, 83 Val, 103 Held-Out Test)</li>
          </ul>
        </div>
      </div>

      <div className="card">
        <div className="card-title">3. Preserved Experimental Findings & Known Limitations</div>
        <p style={{ fontSize: "0.9rem", color: "#334155", marginBottom: 10 }}>
          On the 103-image IDRiD held-out test set, Class-Weighted Cross-Entropy improved accuracy from{" "}
          <strong>47.57%</strong> to <strong>54.37%</strong>, Quadratic Weighted Kappa from{" "}
          <strong>0.5457</strong> to <strong>0.6734</strong>, Severe NPDR recall from{" "}
          <strong>57.9%</strong> to <strong>73.7%</strong>, and Proliferative DR precision from{" "}
          <strong>33.3%</strong> to <strong>100%</strong>.
        </p>
        <p style={{ fontSize: "0.88rem", color: "#92400e", background: "#fffbeb", padding: 12, borderRadius: 8 }}>
          <strong>Identified Limitation:</strong> Mild NPDR (Grade 1) detection remains a limitation
          (0.000 test F1) because solitary microaneurysms (10–30 microns) are attenuated when
          downsampling 4288x2848 images to 224x224, compounded by low Grade 1 prevalence (4.9%).
          This system is an academic research prototype and not a certified clinical diagnostic tool.
        </p>
      </div>
    </div>
  );
}
