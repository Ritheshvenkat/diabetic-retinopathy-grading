import React from "react";
import { AlertTriangle, Eye, Layers, ShieldAlert } from "lucide-react";
import ProbabilityChart from "../components/ProbabilityChart";
import QuadrantChart from "../components/QuadrantChart";
import SeverityBadge from "../components/SeverityBadge";

export default function PredictionResults({ result, onNavigate }) {
  if (!result) {
    return (
      <div className="card">
        <div className="card-title">No Prediction Selected</div>
        <p style={{ color: "#475569", marginBottom: 14 }}>
          Upload a retinal fundus image or select a record from Prediction History to view results.
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onNavigate("upload")}
        >
          Go to Upload & Predict
        </button>
      </div>
    );
  }

  const { prediction, comparison_prediction, gradcam, quadrants, explanation, quality_metrics } =
    result;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Prediction Results — {result.filename}</h2>
          <p>
            Model: <strong>{prediction.model_variant === "weighted" ? "Class-Weighted ResNet-18" : "Baseline ResNet-18"}</strong>
            {result.true_grade !== null && result.true_grade !== undefined && (
              <> • IDRiD Ground Truth: <strong>Grade {result.true_grade}</strong></>
            )}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => onNavigate("gradcam")}
        >
          <Eye size={16} /> Open Full Grad-CAM & Quadrant View
        </button>
      </div>

      <div className="grid-4">
        <div className="card kpi-card">
          <span className="kpi-label">Predicted DR Grade</span>
          <div style={{ marginTop: 4 }}>
            <SeverityBadge grade={prediction.predicted_grade} label={prediction.predicted_label} />
          </div>
          <span className="kpi-sub">Risk Level: {prediction.risk_level}</span>
        </div>

        <div className="card kpi-card">
          <span className="kpi-label">Confidence Score</span>
          <span className="kpi-value">{prediction.confidence_pct.toFixed(1)}%</span>
          <span className="kpi-sub">Tier: {prediction.confidence_tier}</span>
        </div>

        <div className="card kpi-card">
          <span className="kpi-label">Detected Laterality</span>
          <span className="kpi-value" style={{ fontSize: "1.35rem" }}>
            {quadrants.orientation.eye_laterality}
          </span>
          <span className="kpi-sub">
            Nasal: {quadrants.orientation.nasal_side} | Temporal: {quadrants.orientation.temporal_side}
          </span>
        </div>

        <div className="card kpi-card">
          <span className="kpi-label">Dominant Quadrant</span>
          <span className="kpi-value" style={{ fontSize: "1.35rem" }}>
            {quadrants.summary.dominant_quadrant} ({quadrants.summary.dominant_percentage.toFixed(1)}%)
          </span>
          <span className="kpi-sub">Shannon Entropy: {quadrants.summary.shannon_entropy}</span>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">
            <span>5-Class Probability Distribution</span>
            <span className="pill">Softmax</span>
          </div>
          <ProbabilityChart probabilities={prediction.class_probabilities} />
          <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 8, fontSize: "0.8rem", color: "#475569" }}>
            {prediction.class_probabilities.map((p) => (
              <span
                key={p.grade}
                style={{
                  background: "#f1f5f9",
                  padding: "4px 8px",
                  borderRadius: 6,
                  borderLeft: `3px solid ${p.color}`,
                }}
              >
                <strong>{p.grade}. {p.name}:</strong> {p.percentage.toFixed(2)}%
              </span>
            ))}
            <span style={{ padding: "4px 6px", fontWeight: 600 }}>
              Total: {prediction.class_probabilities.reduce((acc, p) => acc + p.percentage, 0).toFixed(2)}%
            </span>
          </div>
          {comparison_prediction && (
            <div
              style={{
                marginTop: 14,
                padding: 12,
                background: "#f8fafc",
                borderRadius: 8,
                fontSize: "0.85rem",
              }}
            >
              <strong>
                Alternate Model ({comparison_prediction.model_variant === "weighted" ? "Class-Weighted" : "Baseline Standard CE"}):
              </strong>{" "}
              Grade {comparison_prediction.predicted_grade} ({comparison_prediction.predicted_label}) —{" "}
              {comparison_prediction.confidence_pct.toFixed(1)}% confidence
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title">
            <span>Anatomical Quadrant Activation Energy</span>
            <span className="pill">{quadrants.summary.spatial_pattern}</span>
          </div>
          <QuadrantChart energies={quadrants.energies} />
          <div style={{ marginTop: 12, fontSize: "0.84rem", color: "#475569" }}>
            Superior: <strong>{quadrants.summary.superior_pct}%</strong> • Inferior:{" "}
            <strong>{quadrants.summary.inferior_pct}%</strong> • Temporal:{" "}
            <strong>{quadrants.summary.temporal_pct}%</strong> • Nasal:{" "}
            <strong>{quadrants.summary.nasal_pct}%</strong>
          </div>
        </div>
      </div>

      <div className="grid-3">
        <div className="image-frame">
          <img src={gradcam.preprocessed_url} alt="Preprocessed 224x224" />
          <div className="image-caption">Preprocessed Input (224x224)</div>
        </div>
        <div className="image-frame">
          <img src={gradcam.overlay_url} alt="Grad-CAM Heatmap Overlay" />
          <div className="image-caption">
            Grad-CAM Overlay (layer4 • {gradcam.stats.high_activation_area_pct}% focal area)
          </div>
        </div>
        <div className="image-frame">
          <img src={gradcam.quadrant_url} alt="Anatomical Quadrant Overlay" />
          <div className="image-caption">
            Quadrant Map ({quadrants.orientation.laterality_code} • OD Marked)
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">
            <span>Explainable AI Clinical Summary</span>
            <Layers size={18} color="#0284c7" />
          </div>
          <div className="explanation-box">
            <div className="explanation-item">
              <h4>Diagnostic Finding</h4>
              <p>{explanation.headline}</p>
            </div>
            <div className="explanation-item">
              <h4>Pathological Context</h4>
              <p>{explanation.pathology_note}</p>
            </div>
            <div className="explanation-item">
              <h4>Grad-CAM & Quadrant Localization</h4>
              <p>{explanation.quadrant_note}</p>
            </div>
            <div className="explanation-item" style={{ borderLeftColor: "#f59e0b" }}>
              <h4>Clinical Recommendation & Disclaimer</h4>
              <p>
                {prediction.recommendation} {explanation.caution_note}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-title">
            <span>OpenCV Preprocessing & Quality Audit</span>
            <ShieldAlert size={18} color="#0d9488" />
          </div>
          <table className="data-table">
            <tbody>
              <tr>
                <td>Original Resolution</td>
                <td>
                  <strong>
                    {quality_metrics.original_width} x {quality_metrics.original_height} px
                  </strong>
                </td>
              </tr>
              <tr>
                <td>Model Input Tensor</td>
                <td><strong>{quality_metrics.target_input_size} RGB</strong></td>
              </tr>
              <tr>
                <td>Retinal ROI Coverage</td>
                <td><strong>{quality_metrics.retina_coverage_pct}%</strong></td>
              </tr>
              <tr>
                <td>Camera Aperture Mask</td>
                <td><strong>{quality_metrics.aperture_mask_pct}%</strong></td>
              </tr>
              <tr>
                <td>Mean ROI Intensity</td>
                <td><strong>{quality_metrics.mean_roi_intensity}</strong></td>
              </tr>
              <tr>
                <td>Exposure Audit</td>
                <td>
                  <span className="pill">{quality_metrics.exposure_status}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
