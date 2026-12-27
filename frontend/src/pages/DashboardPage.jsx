import React from "react";
import {
  Activity,
  ArrowRight,
  Eye,
  History,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  Trash2,
  User,
} from "lucide-react";
import SeverityBadge from "../components/SeverityBadge";

export function DashboardSidebar({ activeTab, onNavigate, onLogout, user }) {
  return (
    <aside className="dashboard-sidebar">
      <div style={{ paddingBottom: 14, marginBottom: 14, borderBottom: "1px solid var(--stone)" }}>
        <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
          Signed In As
        </div>
        <div style={{ fontWeight: 700, fontSize: "0.96rem", marginTop: 2 }}>{user?.full_name}</div>
        <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", wordBreak: "break-all" }}>
          {user?.email}
        </div>
      </div>

      <button
        type="button"
        className={`dash-nav-btn ${activeTab === "dashboard" ? "active" : ""}`}
        onClick={() => onNavigate("dashboard")}
      >
        <LayoutDashboard size={17} />
        Dashboard
      </button>
      <button
        type="button"
        className={`dash-nav-btn ${activeTab === "detection" ? "active" : ""}`}
        onClick={() => onNavigate("detection")}
      >
        <PlusCircle size={17} />
        New Analysis
      </button>
      <button
        type="button"
        className={`dash-nav-btn ${activeTab === "history" ? "active" : ""}`}
        onClick={() => onNavigate("history")}
      >
        <History size={17} />
        Analysis History
      </button>
      <button
        type="button"
        className={`dash-nav-btn ${activeTab === "profile" ? "active" : ""}`}
        onClick={() => onNavigate("profile")}
      >
        <User size={17} />
        Profile
      </button>

      <hr style={{ border: "none", borderTop: "1px solid var(--stone)", margin: "12px 0" }} />

      <button type="button" className="dash-nav-btn" onClick={onLogout} style={{ color: "var(--danger-text)" }}>
        <LogOut size={17} />
        Logout
      </button>
    </aside>
  );
}

export default function DashboardPage({
  user,
  historyData,
  onNavigate,
  onLogout,
  onSelectHistory,
  onDeleteHistory,
  mode = "dashboard",
}) {
  const records = historyData?.records || [];
  const summary = historyData?.summary;
  const latest = summary?.latest_prediction || records[0] || null;
  const totalAnalyses = summary?.total_predictions ?? records.length;

  return (
    <div className="container">
      <div className="dashboard-shell">
        <DashboardSidebar
          activeTab={mode}
          onNavigate={onNavigate}
          onLogout={onLogout}
          user={user}
        />

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {mode === "dashboard" && (
            <>
              {/* Welcome Banner */}
              <div className="panel" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
                <div>
                  <span className="eyebrow">Personal Clinical Workspace</span>
                  <h1 style={{ fontSize: "1.65rem", marginBottom: 4 }}>
                    Welcome back, {user?.full_name}
                  </h1>
                  <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>
                    Review your saved retinal fundus analyses or run a new ResNet-18 screening.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onNavigate("detection")}
                >
                  New Retinal Analysis
                  <ArrowRight size={16} />
                </button>
              </div>

              {/* KPI Strip */}
              <div className="metrics-strip" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
                <div className="metric-cell">
                  <div className="metric-label">Total Images Analysed</div>
                  <div className="metric-value">{totalAnalyses}</div>
                  <div className="metric-sub">Saved in MySQL history</div>
                </div>

                <div className="metric-cell">
                  <div className="metric-label">Latest Prediction</div>
                  <div className="metric-value" style={{ fontSize: "1.25rem", marginTop: 4 }}>
                    {latest ? <SeverityBadge grade={latest.predicted_grade} label={latest.predicted_label} /> : "No scans yet"}
                  </div>
                  <div className="metric-sub">
                    {latest ? `Confidence: ${latest.confidence_pct}% (${latest.confidence_tier})` : "Upload a fundus image to begin"}
                  </div>
                </div>

                <div className="metric-cell">
                  <div className="metric-label">Account Profile</div>
                  <div className="metric-value" style={{ fontSize: "1.1rem", marginTop: 4 }}>
                    {user?.full_name}
                  </div>
                  <div className="metric-sub">
                    <a
                      href="#profile"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate("profile");
                      }}
                    >
                      Manage profile & password
                    </a>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Analysis History Table */}
          <div className="panel">
            <div className="panel-title">
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Activity size={18} color="#315C48" />
                {mode === "history" ? "Complete Analysis History" : "Recent Analysis History"}
              </span>
              {mode === "dashboard" && records.length > 5 && (
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => onNavigate("history")}
                >
                  View All ({records.length})
                </button>
              )}
            </div>

            {records.length === 0 ? (
              <div style={{ padding: "28px 0", textAlign: "center", color: "var(--text-secondary)" }}>
                <p style={{ marginBottom: 14 }}>
                  You have not analysed any retinal fundus images while signed in yet.
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onNavigate("detection")}
                >
                  Start First Analysis
                </button>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Image File</th>
                      <th>Predicted Grade</th>
                      <th>Confidence</th>
                      <th>Quadrant / Eye</th>
                      <th>Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(mode === "dashboard" ? records.slice(0, 6) : records).map((rec) => (
                      <tr key={rec.id}>
                        <td><strong>{rec.filename}</strong></td>
                        <td>
                          <SeverityBadge grade={rec.predicted_grade} label={rec.predicted_label} />
                        </td>
                        <td>{rec.confidence_pct}% ({rec.confidence_tier})</td>
                        <td>{rec.dominant_quadrant} / {rec.eye_laterality}</td>
                        <td style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                          {rec.analysis_date ? new Date(rec.analysis_date).toLocaleString() : "—"}
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: 8 }}>
                            <button
                              type="button"
                              className="btn btn-sm btn-secondary"
                              onClick={() => onSelectHistory(rec.id)}
                            >
                              <Eye size={14} />
                              View
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger-outline"
                              onClick={() => onDeleteHistory(rec.id)}
                              title="Delete record"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
