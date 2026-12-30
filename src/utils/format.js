export const CATEGORIES = [
  { value: "pothole", label: "Pothole", color: "#2563eb" },
  { value: "garbage", label: "Garbage", color: "#f59e0b" },
  { value: "water_leakage", label: "Water Leakage", color: "#06b6d4" },
  { value: "damaged_road", label: "Damaged Road", color: "#7c3aed" },
  { value: "drainage_issue", label: "Drainage Issue", color: "#ef4444" },
  { value: "other", label: "Other", color: "#64748b" },
];

export const PRIORITIES = ["critical", "high", "medium", "low"];

export const WORKFLOW_STATUSES = [
  "open",
  "needs_manual_triage",
  "duplicate_linked",
  "assigned",
  "in_progress",
  "resolution_submitted",
  "resolved",
  "rejected",
  "reopened",
];

export const PIPELINE_STEPS = [
  { key: "queued", label: "Queued & Media Stored", desc: "Files saved securely to storage" },
  { key: "running_yolo_image", label: "YOLO Image Detection", desc: "Scanning photo for civic hazards" },
  { key: "processing_video", label: "Video Frame Analysis", desc: "Sampling keyframes & running YOLO" },
  { key: "transcribing_voice", label: "Voice Transcription (Whisper)", desc: "Auto-detecting language & translating" },
  { key: "analyzing_text", label: "NLP Urgency Analysis", desc: "Extracting keywords & urgency score" },
  { key: "fusing_modalities", label: "Multimodal Fusion", desc: "Combining image, video, voice & text" },
  { key: "geocoding", label: "Reverse Geocoding", desc: "Resolving street address & ward" },
  { key: "checking_duplicates", label: "Duplicate Check", desc: "Clustering nearby similar reports" },
  { key: "scoring_severity", label: "Explainable Severity & SLA", desc: "Calculating 0–100 score & routing" },
  { key: "completed", label: "Pipeline Completed", desc: "Ready for triage & dispatch" },
];

export function labelize(value) {
  if (!value) return "—";
  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function priorityColor(priority) {
  switch (priority) {
    case "critical":
      return "#ef4444";
    case "high":
      return "#f59e0b";
    case "medium":
      return "#2563eb";
    default:
      return "#64748b";
  }
}

export function categoryColor(cat) {
  return CATEGORIES.find((c) => c.value === cat)?.color || "#64748b";
}

export function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatSla(slaDueAt, workflowStatus) {
  if (!slaDueAt) return { text: "No SLA", tone: "neutral" };
  if (workflowStatus === "resolved" || workflowStatus === "rejected") {
    return { text: labelize(workflowStatus), tone: "success" };
  }
  const diffMs = new Date(slaDueAt).getTime() - Date.now();
  const absHours = Math.round(Math.abs(diffMs) / 36e5);
  if (diffMs < 0) {
    if (absHours < 1) return { text: "Overdue", tone: "danger" };
    return { text: `${absHours}h overdue`, tone: "danger" };
  }
  if (absHours >= 48) {
    return { text: `${Math.round(absHours / 24)}d left`, tone: "neutral" };
  }
  if (absHours <= 12) {
    return { text: `${Math.max(1, absHours)}h left`, tone: "warning" };
  }
  return { text: `${absHours}h left`, tone: "primary" };
}

export function initials(name) {
  if (!name) return "U";
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

export function formatBytes(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function canReopen(complaint) {
  if (!complaint || complaint.workflow_status !== "resolved") return false;
  if (!complaint.resolved_at) return true;
  const ageDays = (Date.now() - new Date(complaint.resolved_at).getTime()) / 864e5;
  return ageDays <= 7;
}

export function exportRowsCsv(filename, headers, rows) {
  const esc = (val) => `"${String(val ?? "").replaceAll('"', '""')}"`;
  const csv = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
