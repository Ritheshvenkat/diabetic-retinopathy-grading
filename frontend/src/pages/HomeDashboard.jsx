import React from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, Eye, UploadCloud } from "lucide-react";
import ModelComparisonChart from "../components/ModelComparisonChart";
import SeverityBadge from "../components/SeverityBadge";

export default function HomeDashboard({
  benchmarksData,
  historyData,
  onNavigate,
  onSelectHistory,
}) {
  const benchmarks = benchmarksData?.benchmarks;
  const weighted = benchmarks?.test_comparison?.weighted;
  const recent = historyData?.records?.slice(0, 5) || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Diabetic Retinopathy AI Clinical Research Dashboard</h2>
          <p>
            5-Class ICDR Severity Grading with Grad-CAM Explainability & Anatomical Quadrant Analysis
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onNavigate("upload")}
        >
          <UploadCloud size={18} />
          Analyze Fundus Image
        </button>
      </div>

      <div className="alert alert-info">
        <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Academic Research Prototype:</strong> Preserved reference metrics below are from the
          previous IDRiD held-out test evaluation (103 patients) using ResNet-18. Mild NPDR (Grade 1)
          remains a known sensitivity limitation at 224x224 input resolution.
        </div>
      </div>

      <div className="grid-4">
        <div className="card kpi-card">
          <span className="kpi-label">Weighted Model Accuracy</span>
          <span className="kpi-value">{weighted ? `${weighted.accuracy_pct}%` : "54.37%"}</span>
          <span className="kpi-sub">Held-out IDRiD Test Set (103 images)</span>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Quadratic Weighted Kappa</span>
          <span className="kpi-value">{weighted ? weighted.qwk : "0.6734"}</span>
          <span className="kpi-sub">Up from 0.5457 (Baseline CE)</span>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Severe NPDR Recall</span>
          <span className="kpi-value">{weighted ? `${weighted.severe_npdr_recall_pct}%` : "73.7%"}</span>
          <span className="kpi-sub">14/19 severe cases detected</span>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Proliferative DR Precision</span>
          <span className="kpi-value">{weighted ? `${weighted.pdr_precision_pct}%` : "100%"}</span>
          <span className="kpi-sub">Zero false-positive PDR calls</span>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">
            <span>Class-Weighted vs Standard Cross-Entropy (IDRiD Test)</span>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: "6px 12px", fontSize: "0.8rem" }}
              onClick={() => onNavigate("analytics")}
            >
              Full Benchmarks <ArrowRight size={14} />
            </button>
          </div>
          <ModelComparisonChart testComparison={benchmarks?.test_comparison} />
        </div>

        <div className="card">
          <div className="card-title">
            <span>ICDR 5-Class Severity Scale</span>
            <span className="pill">ResNet-18</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {(benchmarksData?.classes || []).map((cls) => (
              <div
                key={cls.grade}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "8px 10px",
                  background: "#f8fafc",
                  borderRadius: 8,
                  gap: 10,
                }}
              >
                <div>
                  <SeverityBadge grade={cls.grade} label={cls.name} />
                  <div style={{ fontSize: "0.8rem", color: "#475569", marginTop: 4 }}>
                    {cls.clinical_criteria}
                  </div>
                </div>
                <span className="pill">{cls.risk_level}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">
          <span>Recent Prediction History ({historyData?.summary?.total_predictions || 0} total)</span>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ padding: "6px 12px", fontSize: "0.8rem" }}
            onClick={() => onNavigate("history")}
          >
            View All <ArrowRight size={14} />
          </button>
        </div>

        {recent.length === 0 ? (
          <div style={{ color: "#64748b", fontSize: "0.9rem", padding: "12px 0" }}>
            No predictions recorded yet. Upload a retinal fundus image or run a sample IDRiD test image
            to generate Grad-CAM and quadrant analysis.
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>File</th>
                <th>Model</th>
                <th>Predicted Grade</th>
                <th>Confidence</th>
                <th>Eye / Dominant Quadrant</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((row) => (
                <tr key={row.id}>
                  <td>{row.filename}</td>
                  <td>
                    <span className="pill">{row.model_variant}</span>
                  </td>
                  <td>
                    <SeverityBadge grade={row.predicted_grade} label={row.predicted_label} />
                  </td>
                  <td>{(row.confidence_score * 100).toFixed(1)}% ({row.confidence_tier})</td>
                  <td>
                    {row.eye_laterality} • {row.dominant_quadrant}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: "4px 10px", fontSize: "0.8rem" }}
                      onClick={() => onSelectHistory(row.id)}
                    >
                      <Eye size={14} /> Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
