import React from "react";

const GRADE_LABELS = {
  0: "Grade 0 — No DR",
  1: "Grade 1 — Mild NPDR",
  2: "Grade 2 — Moderate NPDR",
  3: "Grade 3 — Severe NPDR",
  4: "Grade 4 — Proliferative DR",
};

export default function SeverityBadge({ grade, label }) {
  const safeGrade = Number.isInteger(grade) ? grade : 0;
  return (
    <span className={`severity-badge grade-${safeGrade}`}>
      {label ? `Grade ${safeGrade} — ${label}` : GRADE_LABELS[safeGrade] || `Grade ${safeGrade}`}
    </span>
  );
}
