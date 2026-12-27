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

const GRADE_COLORS = ["#315C48", "#6B8B74", "#A8B9A0", "#C47B60", "#9E3B33"];

export default function ProbabilityChart({ classProbabilities = [] }) {
  const data = {
    labels: classProbabilities.map((c) => `G${c.grade}: ${c.name}`),
    datasets: [
      {
        label: "Predicted Probability (%)",
        data: classProbabilities.map((c) => c.percentage),
        backgroundColor: classProbabilities.map((c, idx) => GRADE_COLORS[idx] || "#315C48"),
        borderRadius: 6,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.parsed.y.toFixed(2)}%`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        ticks: { callback: (val) => `${val}%`, color: "#5B635E" },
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
