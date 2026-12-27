import React from "react";
import ModelComparisonChart from "../components/ModelComparisonChart";

const PIPELINE_STEPS = [
  {
    step: "01",
    title: "Retinal Fundus Image Acquisition",
    detail:
      "Evaluated on the Indian Diabetic Retinopathy Image Dataset (IDRiD): 516 macula-centered fundus photographs (4288x2848) split into 330 training, 83 validation, and 103 held-out test images.",
  },
  {
    step: "02",
    title: "Image Quality Assessment",
    detail:
      "OpenCV segments the illuminated retinal aperture (grayscale > 15) from the dark camera border, verifying minimum resolution, retinal coverage percentage, mean ROI intensity, and contrast standard deviation.",
  },
  {
    step: "03",
    title: "Image Preprocessing",
    detail:
      "Inputs are resized to 224x224 and normalized using ImageNet mean [0.485, 0.456, 0.406] and std [0.229, 0.224, 0.225]. A parallel LAB-space CLAHE preview (clipLimit=2.0, tileGridSize=8x8) enhances microvascular visibility.",
  },
  {
    step: "04",
    title: "Deep Learning Classification (Weighted vs Baseline)",
    detail:
      "To counter severe class imbalance in IDRiD, inverse-frequency class weights [0.617, 4.125, 0.606, 1.119, 1.692] were applied to Cross-Entropy loss and benchmarked against standard unweighted Cross-Entropy.",
  },
  {
    step: "05",
    title: "ResNet-18 Architecture",
    detail:
      "ImageNet-pretrained ResNet-18 backbone (~11.18M parameters) with a replaced 5-class linear classification head (512 -> 5), trained for 5 epochs with AdamW and cosine/step evaluation.",
  },
  {
    step: "06",
    title: "Quadrant-Based Retinal Analysis",
    detail:
      "Optic disc center is localized via weighted red-green reflectance (0.6*R + 0.4*G) inside an eroded retinal mask. Since the optic disc is strictly nasal, the system infers Left Eye (OS) vs Right Eye (OD) and maps attention to ST, SN, IT, and IN quadrants.",
  },
  {
    step: "07",
    title: "ETDRS 4-2-1 Reasoning & Entropy",
    detail:
      "Normalized quadrant energy shares and normalized Shannon entropy in [0, 1] quantify whether pathology is focal (single quadrant dominance) or pan-retinal/symmetric across quadrants, aligning with ETDRS 4-2-1 criteria.",
  },
  {
    step: "08",
    title: "Explainability Using Grad-CAM",
    detail:
      "Forward and backward hooks on ResNet-18 layer4[-1] (7x7x512) compute gradient-weighted class activation maps, masked to the retinal aperture and blended (0.58 original / 0.42 JET heatmap).",
  },
  {
    step: "09",
    title: "Final DR Grading & Clinical Summary",
    detail:
      "Combines the 5-class softmax probabilities, confidence tier (High >=70%, Moderate >=45%, Low <45%), runner-up grade, and quadrant pattern into an interpretable report.",
  },
];

export default function TechnologyPage({ benchmarksData }) {
  const testComparison = benchmarksData?.benchmarks?.test_comparison;

  return (
    <div>
      <section className="page-banner">
        <div className="container">
          <span className="eyebrow">System Methodology</span>
          <h1>Technology & Explainable AI Architecture</h1>
          <p>
            A transparent breakdown of the exact preprocessing, ResNet-18 classification, Grad-CAM
            localization, and anatomical quadrant pipeline implemented in this project.
          </p>
        </div>
      </section>

      {/* 9-Step Methodology */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">9-Stage Pipeline</span>
            <h2>Implemented Methodology</h2>
          </div>

          <div className="editorial-list">
            {PIPELINE_STEPS.map((item) => (
              <div className="editorial-row" key={item.step}>
                <span className="editorial-step">STAGE {item.step}</span>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Architecture & Workflow Diagrams */}
      <section className="section section-white">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">Diagrams</span>
            <h2>System Architecture & Processing Workflows</h2>
            <p>
              Visual architecture and workflow diagrams from our project documentation.
            </p>
          </div>

          <div className="split-grid" style={{ marginBottom: 24 }}>
            <figure className="figure-frame">
              <img src="/assets/arch_diagram.png" alt="System Architecture Diagram" />
              <figcaption>
                <strong>System Architecture:</strong> React frontend, Flask REST API, PyTorch
                ResNet-18 inference, Grad-CAM + Quadrant XAI, and MySQL persistence.
              </figcaption>
            </figure>

            <figure className="figure-frame">
              <img src="/assets/resnet18_workflow.png" alt="ResNet-18 Classification Workflow" />
              <figcaption>
                <strong>ResNet-18 Classification Workflow:</strong> Feature extraction through
                residual blocks and 5-class ICDR softmax grading.
              </figcaption>
            </figure>
          </div>

          <div className="split-grid">
            <figure className="figure-frame">
              <img src="/assets/preprocessing_workflow.png" alt="Image Preprocessing Workflow" />
              <figcaption>
                <strong>Preprocessing Workflow:</strong> Retinal ROI audit, 224x224 resizing,
                ImageNet normalization, and LAB-space CLAHE enhancement.
              </figcaption>
            </figure>

            <figure className="figure-frame">
              <img src="/assets/gradcam_quadrant_workflow.png" alt="Grad-CAM and Quadrant Workflow" />
              <figcaption>
                <strong>Grad-CAM & Quadrant Workflow:</strong> layer4[-1] activation mapping with
                optic-disc-anchored ST, SN, IT, and IN quadrant partitioning.
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Quantitative Benchmark Comparison */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">IDRiD Held-Out Test Evaluation (N = 103)</span>
            <h2>Baseline vs. Class-Weighted ResNet-18</h2>
            <p>
              Empirical comparison on the 103-image IDRiD test set demonstrating the impact of
              class-weighted loss on severe and proliferative grades.
            </p>
          </div>

          <div className="panel" style={{ marginBottom: 24 }}>
            <ModelComparisonChart testComparison={testComparison} />
          </div>

          {testComparison && (
            <div className="panel table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Model Variant</th>
                    <th>Loss Function</th>
                    <th>Accuracy</th>
                    <th>QWK</th>
                    <th>Macro F1</th>
                    <th>Severe NPDR Recall</th>
                    <th>PDR Precision</th>
                  </tr>
                </thead>
                <tbody>
                  {[testComparison.baseline, testComparison.weighted].map((row) => (
                    <tr key={row.model}>
                      <td><strong>{row.model}</strong></td>
                      <td>{row.loss}</td>
                      <td>{row.accuracy_pct}%</td>
                      <td>{row.qwk}</td>
                      <td>{row.macro_f1}</td>
                      <td>{row.severe_npdr_recall_pct}%</td>
                      <td>{row.pdr_precision_pct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
