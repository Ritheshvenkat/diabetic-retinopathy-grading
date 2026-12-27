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

export default function QuadrantChart({ energies = {} }) {
  const order = ["ST", "SN", "IT", "IN"];
  const labels = order.map((code) => `${code} (${energies[code]?.name || code})`);
  const values = order.map((code) => energies[code]?.percentage ?? 0);

  const data = {
    labels,
    datasets: [
      {
        label: "Grad-CAM Energy Share (%)",
        data: values,
        backgroundColor: ["#315C48", "#5E826E", "#A8B9A0", "#C47B60"],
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
          label: (ctx) => `${ctx.parsed.y.toFixed(1)}% of retinal attention`,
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
