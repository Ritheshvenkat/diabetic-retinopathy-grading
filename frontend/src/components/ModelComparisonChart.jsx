import React from "react";
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";
import { Bar } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function ModelComparisonChart({ testComparison }) {
  if (!testComparison) return null;
  const { baseline, weighted } = testComparison;

  const data = {
    labels: [
      "Test Accuracy (%)",
      "QWK (x100)",
      "Macro F1 (x100)",
      "Severe NPDR Recall (%)",
      "PDR Precision (%)",
    ],
    datasets: [
      {
        label: "Baseline ResNet-18",
        data: [
          baseline.accuracy_pct,
          Number((baseline.qwk * 100).toFixed(2)),
          Number((baseline.macro_f1 * 100).toFixed(2)),
          baseline.severe_npdr_recall_pct,
          baseline.pdr_precision_pct,
        ],
        backgroundColor: "#A8B9A0",
        borderRadius: 5,
      },
      {
        label: "Class-Weighted ResNet-18",
        data: [
          weighted.accuracy_pct,
          Number((weighted.qwk * 100).toFixed(2)),
          Number((weighted.macro_f1 * 100).toFixed(2)),
          weighted.severe_npdr_recall_pct,
          weighted.pdr_precision_pct,
        ],
        backgroundColor: "#315C48",
        borderRadius: 5,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "top", labels: { color: "#303632" } },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 105,
        ticks: { callback: (v) => `${v}%`, color: "#5B635E" },
        grid: { color: "#E8E5DC" },
      },
      x: {
        ticks: { color: "#303632", font: { size: 11 } },
        grid: { display: false },
      },
    },
  };

  return (
    <div className="chart-wrap">
      <Bar data={data} options={options} />
    </div>
  );
}
