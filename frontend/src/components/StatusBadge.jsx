import React from "react";
import { labelize, priorityColor } from "../utils/format";

export function PriorityBadge({ priority, solid = false }) {
  const clsMap = solid
    ? {
        critical: "badge badge-solid-danger",
        high: "badge badge-solid-warning",
        medium: "badge badge-solid-primary",
        low: "badge badge-neutral",
      }
    : {
        critical: "badge badge-danger",
        high: "badge badge-warning",
        medium: "badge badge-primary",
        low: "badge badge-neutral",
      };
  return <span className={clsMap[priority] || "badge badge-neutral"}>{labelize(priority)}</span>;
}

export function WorkflowBadge({ status }) {
  const map = {
    open: "badge-danger",
    needs_manual_triage: "badge-warning",
    duplicate_linked: "badge-purple",
    assigned: "badge-primary",
    in_progress: "badge-primary",
    resolution_submitted: "badge-warning",
    resolved: "badge-success",
    rejected: "badge-neutral",
    reopened: "badge-warning",
  };
  return (
    <span className={`badge ${map[status] || "badge-neutral"}`}>{labelize(status)}</span>
  );
}

export function VerificationBadge({ status }) {
  if (status === "ai_verified") {
    return <span className="badge badge-success">AI Verified</span>;
  }
  if (status === "manual_review") {
    return <span className="badge badge-warning">Manual Review</span>;
  }
  return <span className="badge badge-neutral">Pending Verification</span>;
}

export function SeverityMiniBar({ score = 0, priority }) {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const color = priorityColor(priority);
  return (
    <div className="sev-bar">
      <div className="sev-track">
        <div className="sev-fill" style={{ width: `${clamped}%`, background: color }} />
      </div>
      <span className="fw-600 tabular text-xs">{Math.round(clamped)}</span>
    </div>
  );
}
