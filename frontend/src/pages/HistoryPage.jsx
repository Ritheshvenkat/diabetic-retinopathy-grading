import React from "react";
import { Eye, Trash2 } from "lucide-react";
import SeverityBadge from "../components/SeverityBadge";

export default function HistoryPage({ historyData, onSelectHistory, onDeleteHistory }) {
  const records = historyData?.records || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Prediction History</h2>
          <p>Persistent SQLite audit log of all analyzed retinal fundus photographs.</p>
        </div>
        <span className="pill">{records.length} Records</span>
      </div>

      <div className="card">
        {records.length === 0 ? (
          <div style={{ color: "#64748b", padding: "24px 0", textAlign: "center" }}>
            No prediction records found in SQLite database.
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Timestamp (UTC)</th>
                <th>Filename</th>
                <th>Model</th>
                <th>Predicted Grade</th>
                <th>Confidence</th>
                <th>Laterality & Quadrant</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.map((row) => (
                <tr key={row.id}>
                  <td>#{row.id}</td>
                  <td>{new Date(row.created_at).toLocaleString()}</td>
                  <td><strong>{row.filename}</strong></td>
                  <td><span className="pill">{row.model_variant}</span></td>
                  <td>
                    <SeverityBadge grade={row.predicted_grade} label={row.predicted_label} />
                  </td>
                  <td>
                    {(row.confidence_score * 100).toFixed(1)}% ({row.confidence_tier})
                  </td>
                  <td>
                    {row.eye_laterality} • {row.dominant_quadrant} (H={row.shannon_entropy})
                  </td>
                  <td style={{ display: "flex", gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: "4px 10px", fontSize: "0.8rem" }}
                      onClick={() => onSelectHistory(row.id)}
                    >
                      <Eye size={14} /> View
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      style={{ padding: "4px 10px", fontSize: "0.8rem" }}
                      onClick={() => onDeleteHistory(row.id)}
                    >
                      <Trash2 size={14} />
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
