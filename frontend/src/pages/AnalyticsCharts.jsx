import React from "react";
import { Bar, Doughnut } from "react-chartjs-2";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";
import ModelComparisonChart from "../components/ModelComparisonChart";

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

export default function AnalyticsCharts({ benchmarksData, historyData }) {
  const benchmarks = benchmarksData?.benchmarks;
  const dist = benchmarks?.class_distribution;
  const liveCounts = historyData?.summary?.grade_counts || [];

  const idridDistData = dist
    ? {
        labels: dist.labels,
        datasets: [
          { label: "Training (330)", data: dist.train, backgroundColor: "#0ea5e9" },
          { label: "Validation (83)", data: dist.validation, backgroundColor: "#14b8a6" },
          { label: "Held-Out Test (103)", data: dist.test, backgroundColor: "#6366f1" },
        ],
      }
    : null;

  const liveDoughnutData = {
    labels: liveCounts.map((c) => `Grade ${c.grade}: ${c.name}`),
    datasets: [
      {
        data: liveCounts.map((c) => c.count),
        backgroundColor: ["#10b981", "#3b82f6", "#f59e0b", "#f97316", "#ef4444"],
      },
    ],
  };

  const baseline = benchmarks?.test_comparison?.baseline;
  const weighted = benchmarks?.test_comparison?.weighted;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Severity Distribution & Model Benchmarks</h2>
          <p>
            IDRiD dataset class imbalance profile and Standard vs Class-Weighted Cross-Entropy comparison.
          </p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">
            <span>IDRiD Dataset Severity Distribution (516 Images)</span>
            <span className="pill">Stratified 80/20 + Test</span>
          </div>
          {idridDistData && (
            <div style={{ height: 280 }}>
              <Bar
                data={idridDistData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: { y: { beginAtZero: true } },
                }}
              />
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title">
            <span>Live Session Prediction Distribution</span>
            <span className="pill">{historyData?.summary?.total_predictions || 0} runs</span>
          </div>
          {historyData?.summary?.total_predictions > 0 ? (
            <div style={{ height: 280, display: "flex", justifyContent: "center" }}>
              <Doughnut
                data={liveDoughnutData}
                options={{ responsive: true, maintainAspectRatio: false }}
              />
            </div>
          ) : (
            <div style={{ color: "#64748b", paddingTop: 40, textAlign: "center" }}>
              Run predictions to populate live severity distribution.
            </div>
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">
            <span>Standard vs Class-Weighted Test Performance (103 Images)</span>
          </div>
          <ModelComparisonChart testComparison={benchmarks?.test_comparison} />
        </div>

        <div className="card">
          <div className="card-title">
            <span>Preserved Experimental Metrics Table</span>
            <span className="pill">IDRiD Held-Out Test</span>
          </div>
          {baseline && weighted && (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Metric</th>
                  <th>Baseline (Standard CE)</th>
                  <th>Class-Weighted CE</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Accuracy</td>
                  <td>{baseline.accuracy_pct}%</td>
                  <td><strong>{weighted.accuracy_pct}%</strong></td>
                </tr>
                <tr>
                  <td>Quadratic Weighted Kappa (QWK)</td>
                  <td>{baseline.qwk}</td>
                  <td><strong>{weighted.qwk}</strong></td>
                </tr>
                <tr>
                  <td>Macro Precision</td>
                  <td>{baseline.macro_precision}</td>
                  <td><strong>{weighted.macro_precision}</strong></td>
                </tr>
                <tr>
                  <td>Macro Recall</td>
                  <td>{baseline.macro_recall}</td>
                  <td><strong>{weighted.macro_recall}</strong></td>
                </tr>
                <tr>
                  <td>Macro F1</td>
                  <td>{baseline.macro_f1}</td>
                  <td><strong>{weighted.macro_f1}</strong></td>
                </tr>
                <tr>
                  <td>Severe NPDR (Grade 3) Recall</td>
                  <td>{baseline.severe_npdr_recall_pct}%</td>
                  <td><strong>{weighted.severe_npdr_recall_pct}%</strong></td>
                </tr>
                <tr>
                  <td>Proliferative DR (Grade 4) Precision</td>
                  <td>{baseline.pdr_precision_pct}%</td>
                  <td><strong>{weighted.pdr_precision_pct}%</strong></td>
                </tr>
                <tr>
                  <td>Mild NPDR (Grade 1) Test F1</td>
                  <td>{baseline.mild_npdr_f1}</td>
                  <td>{weighted.mild_npdr_f1} (Known Limitation)</td>
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
