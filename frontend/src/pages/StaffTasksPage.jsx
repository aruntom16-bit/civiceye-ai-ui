import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  MapPin,
  Play,
  Upload,
} from "lucide-react";
import { api, mediaUrl } from "../api/client";
import PublicNavbar from "../components/PublicNavbar";
import { PriorityBadge, WorkflowBadge } from "../components/StatusBadge";
import { formatSla, labelize } from "../utils/format";

export default function StaffTasksPage() {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState("all"); // all | urgent | in_progress
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [proofFile, setProofFile] = useState(null);
  const [proofPreview, setProofPreview] = useState("");
  const [remarks, setRemarks] = useState("Issue resolved and area cleaned by field team.");
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const loadTasks = async (keepSelection = true) => {
    setLoading(true);
    try {
      const list = await api.getStaffTasks();
      setTasks(list || []);
      if (!keepSelection || (!selectedId && list?.length)) {
        setSelectedId(list[0]?.id || null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    setSuccessMsg("");
    setError("");
    api
      .getComplaintDetail(selectedId)
      .then(setDetail)
      .catch((err) => setError(err.message));
  }, [selectedId]);

  useEffect(() => {
    return () => {
      if (proofPreview) URL.revokeObjectURL(proofPreview);
    };
  }, [proofPreview]);

  const visibleTasks = tasks.filter((t) => {
    if (filter === "urgent") return t.priority === "critical" || t.priority === "high" || t.is_overdue;
    if (filter === "in_progress") return t.workflow_status === "in_progress";
    return true;
  });

  const handleStart = async () => {
    if (!detail) return;
    setBusy(true);
    setError("");
    try {
      const updated = await api.startTask(detail.id);
      setDetail(updated);
      await loadTasks(true);
      setSuccessMsg("Task marked as In Progress.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleProofChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (proofPreview) URL.revokeObjectURL(proofPreview);
    setProofFile(file);
    setProofPreview(URL.createObjectURL(file));
  };

  const handleResolve = async (e) => {
    e.preventDefault();
    if (!detail || !proofFile) {
      setError("Please upload a resolution proof photo first.");
      return;
    }
    setBusy(true);
    setError("");
    setSuccessMsg("");
    try {
      const fd = new FormData();
      fd.append("remarks", remarks.trim() || "Issue resolved by field team.");
      fd.append("proof_image", proofFile);
      const updated = await api.resolveTask(detail.id, fd);
      setDetail(updated);
      setProofFile(null);
      setProofPreview("");
      await loadTasks(true);
      setSuccessMsg(
        updated.verification_status === "ai_verified"
          ? "AI Verified — Issue resolved and linked duplicates closed!"
          : "Resolution submitted and flagged for manual admin review."
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const beforeImg = detail?.media?.find((m) => m.media_type === "image");
  const afterImg = detail?.media
    ?.filter((m) => m.media_type === "resolution_image")
    ?.slice(-1)[0];
  const verif = detail?.ai_analysis?.resolution_verification;

  return (
    <div>
      <PublicNavbar staffPortal />
      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Field Staff Task Console</h1>
            <p className="page-subtitle">
              SLA-sorted assignments with before/after YOLO resolution verification.
            </p>
          </div>
          <div className="flex gap-8">
            <button
              type="button"
              className={`chip ${filter === "all" ? "active" : ""}`}
              onClick={() => setFilter("all")}
            >
              All ({tasks.length})
            </button>
            <button
              type="button"
              className={`chip ${filter === "urgent" ? "active" : ""}`}
              onClick={() => setFilter("urgent")}
            >
              Urgent
            </button>
            <button
              type="button"
              className={`chip ${filter === "in_progress" ? "active" : ""}`}
              onClick={() => setFilter("in_progress")}
            >
              In Progress
            </button>
          </div>
        </div>

        <div className="staff-split">
          {/* Left Queue */}
          <div className="flex-col gap-12">
            {loading ? (
              <div className="card empty-state">
                <Loader2 className="spin" size={20} />
                <span className="text-xs">Loading assigned tasks...</span>
              </div>
            ) : visibleTasks.length === 0 ? (
              <div className="card empty-state">
                <CheckCircle2 size={24} color="#10b981" />
                <span className="text-sm fw-600">No active tasks in this queue.</span>
              </div>
            ) : (
              visibleTasks.map((t) => {
                const sla = formatSla(t.sla_due_at, t.workflow_status);
                return (
                  <button
                    type="button"
                    key={t.id}
                    className={`task-card ${selectedId === t.id ? "active" : ""}`}
                    onClick={() => setSelectedId(t.id)}
                  >
                    <div className="flex items-center justify-between gap-8">
                      <span className="fw-700 text-xs tabular">{t.tracking_code}</span>
                      <PriorityBadge priority={t.priority} solid />
                    </div>
                    <div className="fw-700 text-sm">
                      {labelize(t.final_category || t.predicted_category)} —{" "}
                      {t.ward || t.address_text || "Location pinned"}
                    </div>
                    <div className="flex items-center justify-between gap-8">
                      <span className={`badge badge-${sla.tone}`}>{sla.text}</span>
                      <WorkflowBadge status={t.workflow_status} />
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right Active Task & Verifier */}
          <div className="card flex-col gap-16">
            {!detail ? (
              <div className="empty-state">
                <span className="muted text-sm">Select a task from the queue to inspect &amp; resolve.</span>
              </div>
            ) : (
              <>
                <div className="flex justify-between items-center flex-wrap gap-12">
                  <div>
                    <div className="flex items-center gap-8 flex-wrap">
                      <h2 style={{ fontSize: 19, fontWeight: 800 }}>
                        {detail.tracking_code} ·{" "}
                        {labelize(detail.final_category || detail.predicted_category)}
                      </h2>
                      <PriorityBadge priority={detail.priority} solid />
                      <span className="text-xs fw-700 muted tabular">
                        {Math.round(detail.severity_score)}/100
                      </span>
                    </div>
                    <div className="flex items-center gap-4 muted text-xs" style={{ marginTop: 4 }}>
                      <MapPin size={13} />
                      <span>
                        {detail.address_text || "No address"}
                        {detail.latitude != null &&
                          ` · ${detail.latitude.toFixed(4)}, ${detail.longitude.toFixed(4)}`}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-8">
                    {detail.latitude != null && (
                      <a
                        className="btn btn-outline btn-sm"
                        target="_blank"
                        rel="noreferrer"
                        href={`https://www.google.com/maps?q=${detail.latitude},${detail.longitude}`}
                      >
                        Directions
                        <ExternalLink size={13} />
                      </a>
                    )}
                    {detail.workflow_status !== "in_progress" &&
                      detail.workflow_status !== "resolved" && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={handleStart}
                          disabled={busy}
                        >
                          <Play size={13} />
                          Start Work
                        </button>
                      )}
                  </div>
                </div>

                <div>
                  <div className="label" style={{ marginBottom: 8 }}>
                    Before vs After Resolution Proof
                  </div>
                  <div className="compare-grid">
                    <div className="compare-box">
                      <span className="compare-tag">BEFORE (Reported)</span>
                      {beforeImg ? (
                        <img
                          src={mediaUrl(beforeImg.annotated_url || beforeImg.file_url)}
                          alt="Reported issue"
                        />
                      ) : (
                        <span className="muted text-xs">No reported image</span>
                      )}
                    </div>
                    <div
                      className={`compare-box ${
                        detail.verification_status === "ai_verified" ? "verified" : ""
                      }`}
                    >
                      <span className="compare-tag">AFTER (Proof Upload)</span>
                      {proofPreview ? (
                        <img src={proofPreview} alt="New proof preview" />
                      ) : afterImg ? (
                        <img
                          src={mediaUrl(afterImg.annotated_url || afterImg.file_url)}
                          alt="Uploaded resolution"
                        />
                      ) : (
                        <label className="btn btn-outline btn-sm" style={{ cursor: "pointer" }}>
                          <Upload size={14} />
                          Upload Resolution Photo
                          <input type="file" accept="image/*" hidden onChange={handleProofChange} />
                        </label>
                      )}
                    </div>
                  </div>
                </div>

                {verif && (
                  <div
                    className={`alert ${
                      verif.status === "ai_verified" ? "alert-success" : "alert-warning"
                    }`}
                  >
                    <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
                    <div>
                      <div className="fw-700">
                        {verif.status === "ai_verified"
                          ? "AI Verified — Issue Resolved"
                          : "Flagged for Manual Review"}
                      </div>
                      <div className="text-xs">{verif.reason}</div>
                    </div>
                  </div>
                )}

                {error && <div className="alert alert-danger">{error}</div>}
                {successMsg && <div className="alert alert-success">{successMsg}</div>}

                <form className="flex-col gap-12" onSubmit={handleResolve}>
                  <div className="field">
                    <label className="label" htmlFor="res-remarks">
                      Resolution Notes
                    </label>
                    <input
                      id="res-remarks"
                      className="input"
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-8 flex-wrap justify-between">
                    <label className="btn btn-outline" style={{ cursor: "pointer" }}>
                      <Upload size={15} />
                      {proofFile ? `Selected: ${proofFile.name}` : "Choose Proof Photo"}
                      <input type="file" accept="image/*" hidden onChange={handleProofChange} />
                    </label>
                    <button
                      type="submit"
                      className="btn btn-success"
                      disabled={busy || !proofFile}
                    >
                      {busy && <Loader2 className="spin" size={15} />}
                      Submit &amp; Run AI Verification
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
