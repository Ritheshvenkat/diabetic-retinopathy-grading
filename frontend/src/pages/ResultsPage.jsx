import React from "react";
import { AlertTriangle, ArrowRight, Download } from "lucide-react";
import ProbabilityChart from "../components/ProbabilityChart";
import QuadrantChart from "../components/QuadrantChart";
import SeverityBadge from "../components/SeverityBadge";
import { downloadAnalysisPdf } from "../utils/pdfReport";

export default function ResultsPage({ result, onNavigate }) {
  if (!result) {
    return (
      <div>
        <section className="page-banner">
          <div className="container">
            <span className="eyebrow">Diagnostic Report</span>
            <h1>Results & Clinical Reports</h1>
            <p>View detailed probability distributions, quadrant mapping, Grad-CAM maps, and export PDF reports.</p>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="panel" style={{ textAlign: "center", padding: "48px 24px" }}>
              <h2 style={{ fontSize: "1.25rem", marginBottom: 8 }}>No Analysis Selected</h2>
              <p style={{ color: "var(--text-secondary)", marginBottom: 20 }}>
                Upload and analyze a retinal fundus image on the Detection page, or select a saved
                scan from your Analysis History.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onNavigate("detection")}
              >
                Go to Detection
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const pred = result.prediction || {};
  const quad = result.quadrants || {};
  const qSummary = quad.summary || {};
  const explanation = result.explanation || {};
  const quality = result.quality_metrics || {};
  const analysisDate = result.analysis_date || result.created_at;

  return (
    <div>
      <section className="page-banner">
        <div className="container" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
          <div>
            <span className="eyebrow">Analysis Report</span>
            <h1>{result.filename}</h1>
            <p>
              Analysed on {analysisDate ? new Date(analysisDate).toLocaleString() : "—"} ·{" "}
              {pred.model_variant === "baseline" ? "Baseline ResNet-18" : "Class-Weighted ResNet-18"}
            </p>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onNavigate("detection")}
            >
              Analyze Another Image
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => downloadAnalysisPdf(result)}
            >
              <Download size={16} />
              Download PDF Report
            </button>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Summary Strip */}
          <div className="metrics-strip">
            <div className="metric-cell">
              <div className="metric-label">Predicted DR Grade</div>
              <div style={{ marginTop: 6 }}>
                <SeverityBadge grade={pred.predicted_grade} label={pred.predicted_label} />
              </div>
              <div className="metric-sub">Risk Level: {pred.risk_level}</div>
            </div>

            <div className="metric-cell">
              <div className="metric-label">Confidence Score</div>
              <div className="metric-value">{pred.confidence_pct}%</div>
              <div className="metric-sub">{pred.confidence_tier} Confidence Tier</div>
            </div>

            <div className="metric-cell">
              <div className="metric-label">Dominant Quadrant</div>
              <div className="metric-value" style={{ fontSize: "1.35rem" }}>
                {qSummary.dominant_quadrant} ({qSummary.dominant_percentage}%)
              </div>
              <div className="metric-sub">{quad.orientation?.eye_laterality}</div>
            </div>

            <div className="metric-cell">
              <div className="metric-label">Shannon Entropy</div>
              <div className="metric-value">{qSummary.shannon_entropy}</div>
              <div className="metric-sub">{qSummary.spatial_pattern}</div>
            </div>
          </div>

          {/* Visual Panels: Preprocessed, CLAHE, Grad-CAM, Quadrants */}
          <div className="grid-4">
            <figure className="figure-frame">
              <img src={result.gradcam?.preprocessed_url} alt="Preprocessed 224x224 fundus" />
              <figcaption><strong>Preprocessed Input</strong> (224x224)</figcaption>
            </figure>
            <figure className="figure-frame">
              <img src={result.gradcam?.clahe_url} alt="CLAHE Enhanced fundus" />
              <figcaption><strong>CLAHE Enhanced</strong> (LAB-space)</figcaption>
            </figure>
            <figure className="figure-frame">
              <img src={result.gradcam?.overlay_url} alt="Grad-CAM Overlay" />
              <figcaption><strong>Grad-CAM Heatmap</strong> (layer4[-1])</figcaption>
            </figure>
            <figure className="figure-frame">
              <img src={result.gradcam?.quadrant_url} alt="Quadrant Partition" />
              <figcaption><strong>Quadrant Partition</strong> (ST/SN/IT/IN)</figcaption>
            </figure>
          </div>

          {/* Charts */}
          <div className="split-grid">
            <div className="panel">
              <h2 style={{ fontSize: "1.1rem", marginBottom: 12 }}>Grade-Wise Probability Distribution</h2>
              <ProbabilityChart classProbabilities={pred.class_probabilities} />
            </div>
            <div className="panel">
              <h2 style={{ fontSize: "1.1rem", marginBottom: 12 }}>Anatomical Quadrant Energy Share</h2>
              <QuadrantChart energies={quad.energies} />
            </div>
          </div>

          {/* Clinical Reasoning & Metadata */}
          <div className="split-grid">
            <div className="panel">
              <h2 style={{ fontSize: "1.1rem", marginBottom: 12 }}>Clinical & XAI Interpretation</h2>
              <p style={{ fontWeight: 600, marginBottom: 10 }}>{explanation.headline}</p>
              <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", marginBottom: 10 }}>
                {explanation.pathology_note}
              </p>
              <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", marginBottom: 10 }}>
                {explanation.quadrant_note}
              </p>
              <p style={{ fontSize: "0.86rem", color: "var(--forest)", fontWeight: 600 }}>
                Recommended Follow-up: {pred.recommendation}
              </p>
            </div>

            <div className="panel">
              <h2 style={{ fontSize: "1.1rem", marginBottom: 12 }}>Image Quality & Model Details</h2>
              <div className="table-wrap">
                <table className="data-table">
                  <tbody>
                    <tr>
                      <td>Original Resolution</td>
                      <td><strong>{quality.original_width} x {quality.original_height}</strong></td>
                    </tr>
                    <tr>
                      <td>Retinal Aperture Coverage</td>
                      <td><strong>{quality.retina_coverage_pct}%</strong></td>
                    </tr>
                    <tr>
                      <td>Exposure Status</td>
                      <td><strong>{quality.exposure_status}</strong></td>
                    </tr>
                    <tr>
                      <td>Runner-up Grade</td>
                      <td><strong>Grade {pred.runner_up?.grade} ({pred.runner_up?.name} — {pred.runner_up?.percentage}%)</strong></td>
                    </tr>
                    {result.comparison_prediction && (
                      <tr>
                        <td>Secondary Model ({result.comparison_prediction.model_variant})</td>
                        <td>
                          <strong>
                            Grade {result.comparison_prediction.predicted_grade} ({result.comparison_prediction.predicted_label} — {result.comparison_prediction.confidence_pct}%)
                          </strong>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Mandatory Academic Disclaimer */}
          <div className="alert alert-warning" style={{ padding: 18 }}>
            <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Academic Research Prototype Disclaimer:</strong> This system is an academic
              research prototype developed for educational and research purposes at BMS Institute of
              Technology and Management. It is not a certified medical device and is not a
              replacement for professional medical diagnosis or clinical evaluation by a qualified
              ophthalmologist.
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
