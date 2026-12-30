import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Loader2,
  MapPin,
  RotateCcw,
  UserCheck,
} from "lucide-react";
import { api, mediaUrl } from "../api/client";
import PublicNavbar from "../components/PublicNavbar";
import SeverityGauge from "../components/SeverityGauge";
import {
  PriorityBadge,
  VerificationBadge,
  WorkflowBadge,
} from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { canReopen, formatDateTime, formatSla, labelize } from "../utils/format";

export default function ComplaintDetailPage({ byTrackingCode = false }) {
  const { id, code } = useParams();
  const { user } = useAuth();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState("annotated"); // original | annotated | compare
  const [showReopen, setShowReopen] = useState(false);
  const [reopenText, setReopenText] = useState("");
  const [reopenBusy, setReopenBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = byTrackingCode
        ? await api.trackByCode(code)
        : await api.getComplaintDetail(id);
      setComplaint(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, code, byTrackingCode]);

  const handleReopen = async (e) => {
    e.preventDefault();
    if (!complaint || reopenText.trim().length < 5) return;
    setReopenBusy(true);
    try {
      const updated = await api.reopenComplaint(complaint.id, reopenText.trim());
      setComplaint(updated);
      setShowReopen(false);
      setReopenText("");
    } catch (err) {
      setError(err.message);
    } finally {
      setReopenBusy(false);
    }
  };

  if (loading) {
    return (
      <div>
        <PublicNavbar />
        <div className="empty-state" style={{ paddingTop: 100 }}>
          <Loader2 className="spin" size={24} />
          <span>Loading complaint &amp; AI analysis...</span>
        </div>
      </div>
    );
  }

  if (error && !complaint) {
    return (
      <div>
        <PublicNavbar />
        <main className="page-container">
          <div className="alert alert-danger">{error}</div>
          <Link to="/" className="btn btn-outline btn-sm" style={{ marginTop: 16 }}>
            <ArrowLeft size={14} />
            Back to Live Map
          </Link>
        </main>
      </div>
    );
  }

  const ai = complaint.ai_analysis;
  const sla = formatSla(complaint.sla_due_at, complaint.workflow_status);
  const imageMedia = complaint.media.filter((m) => m.media_type === "image");
  const videoMedia = complaint.media.filter((m) => m.media_type === "video");
  const audioMedia = complaint.media.filter((m) => m.media_type === "audio");
  const resolutionMedia = complaint.media.filter((m) => m.media_type === "resolution_image");
  const primaryImage = imageMedia[0];
  const latestResImage = resolutionMedia[resolutionMedia.length - 1];
  const fusion = ai?.modality_results?.fusion;
  const imgMod = ai?.modality_results?.image;
  const allowReopen =
    user &&
    (user.id === complaint.user_id || user.role === "admin") &&
    canReopen(complaint);

  return (
    <div>
      <PublicNavbar />
      <main className="page-container flex-col gap-20">
        <div>
          <Link
            to={user?.role === "admin" ? "/admin/complaints" : user ? "/my-reports" : "/"}
            className="muted text-sm flex items-center gap-4"
            style={{ marginBottom: 12 }}
          >
            <ArrowLeft size={15} />
            Back to {user?.role === "admin" ? "Operations Queue" : user ? "My Reports" : "Live Map"}
          </Link>

          <div className="card flex-col gap-12">
            <div className="flex justify-between items-center flex-wrap gap-12">
              <h1 style={{ fontSize: 23, fontWeight: 800, letterSpacing: "-0.02em" }}>
                {complaint.tracking_code} ·{" "}
                {labelize(complaint.final_category || complaint.predicted_category || "Unclassified")}
              </h1>
              {allowReopen && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowReopen((v) => !v)}
                >
                  <RotateCcw size={14} />
                  Reopen Issue
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-8 items-center">
              <PriorityBadge priority={complaint.priority} solid />
              <WorkflowBadge status={complaint.workflow_status} />
              <VerificationBadge status={complaint.verification_status} />
              {complaint.report_count > 1 && (
                <span className="badge badge-purple">
                  {complaint.report_count} Citizen Reports Merged
                </span>
              )}
              {ai && (
                <span className="badge badge-success">
                  AI Confidence: {Math.round((ai.fused_confidence || 0) * 100)}%
                </span>
              )}
              <span className={`badge badge-${sla.tone}`}>SLA: {sla.text}</span>
            </div>

            {showReopen && (
              <form className="flex-col gap-8" onSubmit={handleReopen} style={{ marginTop: 8 }}>
                <label className="label" htmlFor="reopen-remarks">
                  Reason for reopening (allowed within 7 days of resolution)
                </label>
                <div className="flex gap-8 flex-wrap">
                  <input
                    id="reopen-remarks"
                    className="input"
                    style={{ flex: 1, minWidth: 220 }}
                    required
                    minLength={5}
                    placeholder="Issue was not properly fixed..."
                    value={reopenText}
                    onChange={(e) => setReopenText(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary btn-sm" disabled={reopenBusy}>
                    {reopenBusy && <Loader2 className="spin" size={14} />}
                    Confirm Reopen
                  </button>
                </div>
              </form>
            )}

            {error && <div className="alert alert-danger">{error}</div>}
          </div>
        </div>

        <div className="detail-grid">
          {/* Left column: Evidence & Multimodal Fusion */}
          <div className="flex-col gap-20">
            <section className="card">
              <div className="flex items-center justify-between flex-wrap gap-8">
                <div>
                  <h2 className="card-title">Visual Detection Evidence (YOLO)</h2>
                  <p className="card-subtitle">Raw upload, AI bounding boxes &amp; resolution proof</p>
                </div>
                <div className="segmented">
                  <button
                    type="button"
                    className={viewMode === "original" ? "active" : ""}
                    onClick={() => setViewMode("original")}
                  >
                    Original
                  </button>
                  <button
                    type="button"
                    className={viewMode === "annotated" ? "active" : ""}
                    onClick={() => setViewMode("annotated")}
                  >
                    AI Annotated
                  </button>
                  <button
                    type="button"
                    className={viewMode === "compare" ? "active" : ""}
                    onClick={() => setViewMode("compare")}
                  >
                    Before / After
                  </button>
                </div>
              </div>

              {viewMode === "compare" ? (
                <div className="compare-grid" style={{ marginTop: 14 }}>
                  <div className="compare-box">
                    <span className="compare-tag">BEFORE</span>
                    {primaryImage ? (
                      <img
                        src={mediaUrl(primaryImage.annotated_url || primaryImage.file_url)}
                        alt="Before"
                      />
                    ) : (
                      <span className="muted text-xs">No reported image</span>
                    )}
                  </div>
                  <div className={`compare-box ${complaint.verification_status === "ai_verified" ? "verified" : ""}`}>
                    <span className="compare-tag">AFTER</span>
                    {latestResImage ? (
                      <img
                        src={mediaUrl(latestResImage.annotated_url || latestResImage.file_url)}
                        alt="After resolution"
                      />
                    ) : (
                      <span className="muted text-xs">Resolution proof not uploaded yet</span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="evidence-stage">
                  {primaryImage ? (
                    <img
                      src={mediaUrl(
                        viewMode === "annotated" && primaryImage.annotated_url
                          ? primaryImage.annotated_url
                          : primaryImage.file_url
                      )}
                      alt="Reported civic issue"
                    />
                  ) : videoMedia[0] ? (
                    <video controls src={mediaUrl(videoMedia[0].file_url)} />
                  ) : (
                    <span className="muted text-sm">No image or video attached to this report.</span>
                  )}
                </div>
              )}

              {audioMedia[0] && (
                <div style={{ marginTop: 12 }}>
                  <div className="label" style={{ marginBottom: 4 }}>
                    Citizen Voice Evidence
                  </div>
                  <audio controls src={mediaUrl(audioMedia[0].file_url)} style={{ width: "100%" }} />
                </div>
              )}

              <div className="flex flex-wrap gap-8" style={{ marginTop: 12 }}>
                <span className="badge badge-neutral">
                  Engine: {ai?.vision_engine || "N/A"}
                </span>
                <span className="badge badge-neutral">
                  Frames analyzed: {ai?.frames_analyzed ?? 0}
                </span>
                <span className="badge badge-neutral">
                  Inference: {ai?.inference_time_ms ?? 0} ms
                </span>
                <span className="badge badge-neutral">
                  Detections: {ai?.yolo_detections?.length ?? 0}
                </span>
              </div>
            </section>

            <section className="card">
              <div className="flex items-center justify-between flex-wrap gap-8">
                <h2 className="card-title">Multimodal Fusion Inputs</h2>
                {ai?.modality_conflict ? (
                  <span className="badge badge-warning">
                    <AlertTriangle size={12} />
                    Modality Conflict Detected
                  </span>
                ) : (
                  <span className="badge badge-success">
                    <CheckCircle2 size={12} />
                    No Modality Conflict
                  </span>
                )}
              </div>

              <div className="fusion-grid">
                <div className="fusion-subcard">
                  <span className="fw-700 text-xs">Image Modality</span>
                  <div className="text-sm fw-600">
                    {imgMod?.top_category
                      ? `${labelize(imgMod.top_category)} · ${Math.round((imgMod.confidence || 0) * 100)}%`
                      : "Not provided / none"}
                  </div>
                  <span className="muted text-xs">
                    {fusion?.weights?.image
                      ? `Weight: ${Math.round(fusion.weights.image * 100)}%`
                      : "Weight: —"}
                  </span>
                </div>

                <div className="fusion-subcard">
                  <span className="fw-700 text-xs">Voice STT (Whisper)</span>
                  <div className="text-xs">
                    {ai?.voice_transcript_en || ai?.voice_transcript_raw || "No voice note attached."}
                  </div>
                  {ai?.detected_language && (
                    <span className="badge badge-neutral" style={{ alignSelf: "flex-start" }}>
                      Lang: {ai.detected_language} → en
                    </span>
                  )}
                </div>

                <div className="fusion-subcard">
                  <span className="fw-700 text-xs">Text NLP Analysis</span>
                  <div className="text-xs muted">
                    Urgency Score:{" "}
                    <strong style={{ color: "var(--text-primary)" }}>
                      {(ai?.nlp_urgency_score ?? 0).toFixed(2)}
                    </strong>
                  </div>
                  <div className="flex flex-wrap gap-4">
                    {(ai?.nlp_keywords || []).slice(0, 8).map((kw) => (
                      <span key={kw} className="badge badge-neutral" style={{ fontSize: 11 }}>
                        {kw}
                      </span>
                    ))}
                    {(!ai?.nlp_keywords || ai.nlp_keywords.length === 0) && (
                      <span className="muted text-xs">No urgency keywords flagged.</span>
                    )}
                  </div>
                </div>
              </div>

              {complaint.description_text && (
                <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
                  <div className="label">Citizen Description</div>
                  <p className="text-sm" style={{ marginTop: 4 }}>
                    {complaint.description_text}
                  </p>
                </div>
              )}

              {ai?.resolution_verification && (
                <div
                  className={`alert ${
                    ai.resolution_verification.status === "ai_verified"
                      ? "alert-success"
                      : "alert-warning"
                  }`}
                  style={{ marginTop: 14 }}
                >
                  <div>
                    <div className="fw-700">
                      Resolution Verification: {labelize(ai.resolution_verification.status)}
                    </div>
                    <div className="text-xs">{ai.resolution_verification.reason}</div>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right column: Explainable Severity, Routing & Timeline */}
          <div className="flex-col gap-20">
            <section className="card">
              <h2 className="card-title">Explainable Severity Score</h2>
              <p className="card-subtitle">Transparent 0–100 priority breakdown</p>
              <SeverityGauge
                score={complaint.severity_score}
                priority={complaint.priority}
                breakdown={ai?.score_breakdown}
              />
            </section>

            <section className="card flex-col gap-12">
              <h2 className="card-title">Routing &amp; Location</h2>
              <div className="flex items-center justify-between text-sm">
                <span className="muted flex items-center gap-8">
                  <Building2 size={15} /> Department
                </span>
                <span className="fw-600">{complaint.department_name || "Unassigned"}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="muted flex items-center gap-8">
                  <UserCheck size={15} /> Assigned Staff ID
                </span>
                <span className="fw-600">
                  {complaint.assigned_staff_id ? `Staff #${complaint.assigned_staff_id}` : "Unassigned"}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm gap-8">
                <span className="muted flex items-center gap-8">
                  <MapPin size={15} /> Location
                </span>
                <span className="fw-600" style={{ textAlign: "right" }}>
                  {complaint.address_text ||
                    (complaint.latitude != null
                      ? `${complaint.latitude.toFixed(4)}, ${complaint.longitude.toFixed(4)}`
                      : "Not provided")}
                </span>
              </div>
            </section>

            <section className="card">
              <h2 className="card-title">Status History Timeline</h2>
              <div className="timeline">
                {complaint.history.map((h) => (
                  <div className="timeline-item" key={h.id}>
                    <span className="timeline-dot" />
                    <div>
                      <div className="fw-600 text-sm">{labelize(h.new_status)}</div>
                      {h.remarks && <div className="muted text-xs">{h.remarks}</div>}
                      <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                        {formatDateTime(h.created_at)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
