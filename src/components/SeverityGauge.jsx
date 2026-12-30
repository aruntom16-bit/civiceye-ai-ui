import React from "react";
import { labelize, priorityColor } from "../utils/format";

export default function SeverityGauge({ score = 0, priority = "low", breakdown }) {
  const val = Math.max(0, Math.min(100, Number(score) || 0));
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - val / 100);
  const color = priorityColor(priority);

  const components = breakdown?.components || {};
  const rows = [
    {
      label: "Base Category Risk",
      score: components.base_category_risk?.score ?? 0,
      max: components.base_category_risk?.max ?? 20,
    },
    {
      label: "Visual Severity (bbox + count)",
      score: components.visual_severity?.score ?? 0,
      max: components.visual_severity?.max ?? 30,
    },
    {
      label: "Model Confidence Bonus",
      score: components.model_confidence_bonus?.score ?? 0,
      max: components.model_confidence_bonus?.max ?? 10,
    },
    {
      label: "NLP Urgency Score",
      score: components.nlp_urgency_score?.score ?? 0,
      max: components.nlp_urgency_score?.max ?? 25,
    },
    {
      label: "Duplicate Boost",
      score: components.duplicate_boost?.score ?? 0,
      max: components.duplicate_boost?.max ?? 15,
    },
  ];

  return (
    <div>
      <div className="gauge-wrap">
        <svg width="150" height="150" viewBox="0 0 150 150" aria-label={`Severity ${val} out of 100`}>
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="12"
          />
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 75 75)"
            style={{ transition: "stroke-dashoffset 0.5s ease" }}
          />
          <text
            x="75"
            y="71"
            textAnchor="middle"
            fontSize="26"
            fontWeight="800"
            fill="#0f172a"
          >
            {Math.round(val)}
            <tspan fontSize="13" fontWeight="600" fill="#64748b">
              /100
            </tspan>
          </text>
          <text
            x="75"
            y="95"
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill={color}
            style={{ textTransform: "uppercase" }}
          >
            {labelize(priority)}
          </text>
        </svg>
      </div>

      <div className="breakdown-list">
        {rows.map((r) => {
          const pct = r.max > 0 ? Math.min(100, (Number(r.score) / r.max) * 100) : 0;
          return (
            <div className="breakdown-row" key={r.label}>
              <div className="flex justify-between items-center text-xs">
                <span className="muted fw-500">{r.label}</span>
                <span className="fw-600 tabular">
                  {Number(r.score).toFixed(1).replace(/\.0$/, "")} / {r.max}
                </span>
              </div>
              <div className="breakdown-track">
                <div className="breakdown-fill" style={{ width: `${pct}%`, background: color }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
