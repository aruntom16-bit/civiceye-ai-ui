import React from "react";
import { categoryColor, labelize, priorityColor } from "../utils/format";

export function DailyVolumeChart({ data = [] }) {
  if (!data.length) {
    return <div className="empty-state">No trend data available yet.</div>;
  }
  const w = 640;
  const h = 220;
  const pad = { top: 20, right: 16, bottom: 32, left: 36 };
  const maxVal = Math.max(4, ...data.map((d) => d.count));
  const stepX = (w - pad.left - pad.right) / Math.max(1, data.length - 1);

  const pts = data.map((d, i) => ({
    x: pad.left + i * stepX,
    y: pad.top + (1 - d.count / maxVal) * (h - pad.top - pad.bottom),
    ...d,
  }));

  const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaPath = `${linePath} L ${pts[pts.length - 1].x} ${h - pad.bottom} L ${pts[0].x} ${h - pad.bottom} Z`;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    val: Math.round(maxVal * t),
    y: pad.top + (1 - t) * (h - pad.top - pad.bottom),
  }));

  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height: "auto" }}>
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2563eb" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#2563eb" stopOpacity="0.01" />
        </linearGradient>
      </defs>
      {yTicks.map((t) => (
        <g key={t.y}>
          <line
            x1={pad.left}
            x2={w - pad.right}
            y1={t.y}
            y2={t.y}
            stroke="#e2e8f0"
            strokeDasharray="3 3"
          />
          <text x={pad.left - 8} y={t.y + 4} textAnchor="end" fontSize="11" fill="#64748b">
            {t.val}
          </text>
        </g>
      ))}
      <path d={areaPath} fill="url(#areaGrad)" />
      <path d={linePath} fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinejoin="round" />
      {pts.map((p, i) => (
        <g key={p.date}>
          <circle cx={p.x} cy={p.y} r="3.5" fill="#fff" stroke="#2563eb" strokeWidth="2">
            <title>
              {p.date}: {p.count} complaints
            </title>
          </circle>
          {(i % 2 === 0 || i === pts.length - 1) && (
            <text
              x={p.x}
              y={h - 10}
              textAnchor="middle"
              fontSize="10.5"
              fill="#64748b"
            >
              {p.date.slice(5)}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

export function CategoryDonutChart({ counts = {} }) {
  const entries = Object.entries(counts).filter(([, v]) => v > 0);
  const total = entries.reduce((s, [, v]) => s + v, 0);
  if (!total) {
    return <div className="empty-state">No categorized complaints yet.</div>;
  }

  const radius = 58;
  const circ = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-16">
      <svg width="160" height="160" viewBox="0 0 160 160">
        {entries.map(([cat, val]) => {
          const frac = val / total;
          const dash = frac * circ;
          const segOffset = -offset;
          offset += dash;
          return (
            <circle
              key={cat}
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke={categoryColor(cat)}
              strokeWidth="22"
              strokeDasharray={`${dash} ${circ}`}
              strokeDashoffset={segOffset}
              transform="rotate(-90 80 80)"
            >
              <title>
                {labelize(cat)}: {val} ({Math.round(frac * 100)}%)
              </title>
            </circle>
          );
        })}
        <text x="80" y="77" textAnchor="middle" fontSize="22" fontWeight="800" fill="#0f172a">
          {total}
        </text>
        <text x="80" y="96" textAnchor="middle" fontSize="11" fill="#64748b">
          Total
        </text>
      </svg>

      <div className="w-full" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {entries.map(([cat, val]) => (
          <div key={cat} className="flex items-center justify-between text-xs gap-8">
            <span className="flex items-center gap-8" style={{ minWidth: 0 }}>
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: "50%",
                  background: categoryColor(cat),
                  flexShrink: 0,
                }}
              />
              <span className="muted" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {labelize(cat)}
              </span>
            </span>
            <span className="fw-700 tabular">{Math.round((val / total) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HorizontalBarList({ counts = {}, mode = "department" }) {
  const entries = Object.entries(counts);
  const maxVal = Math.max(1, ...entries.map(([, v]) => v));
  if (!entries.length) {
    return <div className="empty-state">No breakdown data yet.</div>;
  }

  return (
    <div className="flex-col gap-12">
      {entries.map(([name, val]) => {
        const pct = (val / maxVal) * 100;
        const color = mode === "priority" ? priorityColor(name) : "#2563eb";
        return (
          <div key={name} className="flex-col gap-4">
            <div className="flex justify-between text-xs">
              <span className="fw-500">{labelize(name)}</span>
              <span className="fw-700 tabular">{val}</span>
            </div>
            <div className="breakdown-track" style={{ height: 9 }}>
              <div
                className="breakdown-fill"
                style={{ width: `${pct}%`, background: color, transition: "width 0.4s ease" }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
