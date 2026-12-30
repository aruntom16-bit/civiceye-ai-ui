import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Camera,
  Check,
  Circle,
  Loader2,
  MapPin,
  Mic,
  Square,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import { api } from "../api/client";
import LeafletMap from "../components/LeafletMap";
import PublicNavbar from "../components/PublicNavbar";
import { PriorityBadge } from "../components/StatusBadge";
import { PIPELINE_STEPS, formatBytes, labelize } from "../utils/format";

export default function ReportIssuePage() {
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [videoFile, setVideoFile] = useState(null);
  const [audioFile, setAudioFile] = useState(null);
  const [audioPreview, setAudioPreview] = useState("");
  const [description, setDescription] = useState("");
  const [coords, setCoords] = useState({ lat: 12.9716, lng: 77.5946 });
  const [includeCoords, setIncludeCoords] = useState(true);

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  // Submission & pipeline polling
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [accepted, setAccepted] = useState(null);
  const [liveStatus, setLiveStatus] = useState(null);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
      if (audioPreview) URL.revokeObjectURL(audioPreview);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [imagePreview, audioPreview]);

  // Poll /complaints/{id}/status until pipeline finishes
  useEffect(() => {
    if (!accepted?.id) return;
    if (
      liveStatus?.processing_status === "completed" ||
      liveStatus?.processing_status === "failed"
    ) {
      return;
    }

    let cancelled = false;
    const poll = async () => {
      try {
        const s = await api.getComplaintStatus(accepted.id);
        if (!cancelled) setLiveStatus(s);
      } catch {
        // retry on next tick
      }
    };
    poll();
    const id = setInterval(poll, 1400);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [accepted?.id, liveStatus?.processing_status]);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleVideoChange = (e) => {
    const file = e.target.files?.[0];
    if (file) setVideoFile(file);
  };

  const handleAudioChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (audioPreview) URL.revokeObjectURL(audioPreview);
    setAudioFile(file);
    setAudioPreview(URL.createObjectURL(file));
  };

  const startRecording = async () => {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const file = new File([blob], "voice_note.webm", { type: "audio/webm" });
        if (audioPreview) URL.revokeObjectURL(audioPreview);
        setAudioFile(file);
        setAudioPreview(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    } catch {
      setError("Microphone access unavailable. You can upload an audio file instead.");
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recording) {
      recorderRef.current.stop();
      setRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setIncludeCoords(true);
      },
      () => setError("Could not read your GPS location. Click the map to drop a pin.")
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!imageFile && !videoFile && !audioFile && !description.trim()) {
      setError("Please provide at least one modality: Photo, Video, Voice, or Text.");
      return;
    }

    const fd = new FormData();
    if (description.trim()) fd.append("description_text", description.trim());
    if (includeCoords && coords) {
      fd.append("latitude", String(coords.lat));
      fd.append("longitude", String(coords.lng));
    }
    if (imageFile) fd.append("image", imageFile);
    if (videoFile) fd.append("video", videoFile);
    if (audioFile) fd.append("audio", audioFile);

    setSubmitting(true);
    try {
      const res = await api.submitComplaint(fd);
      setAccepted(res);
      setLiveStatus({
        processing_status: res.processing_status,
        processing_stage: res.processing_stage,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setImageFile(null);
    setImagePreview("");
    setVideoFile(null);
    setAudioFile(null);
    setAudioPreview("");
    setDescription("");
    setAccepted(null);
    setLiveStatus(null);
    setError("");
  };

  const activeStage = liveStatus?.processing_stage || "";
  const activeStageIndex = PIPELINE_STEPS.findIndex((s) => s.key === activeStage);
  const isCompleted = liveStatus?.processing_status === "completed";
  const isFailed = liveStatus?.processing_status === "failed";

  return (
    <div>
      <PublicNavbar />
      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Report a Civic Issue</h1>
            <p className="page-subtitle">
              Combine Photo, Video, Voice, or Text. Our multimodal AI classifies, scores severity,
              checks duplicates, and routes your report.
            </p>
          </div>
          {accepted && (
            <button type="button" className="btn btn-outline btn-sm" onClick={resetForm}>
              Submit Another Report
            </button>
          )}
        </div>

        <div className="report-grid">
          <form className="card flex-col gap-20" onSubmit={handleSubmit}>
            <div>
              <h2 className="card-title">Multimodal Submission Form</h2>
              <p className="card-subtitle">Upload evidence across any mix of formats</p>
            </div>

            <div className="modality-grid">
              {/* Image */}
              <div className={`drop-box ${imageFile ? "filled" : ""}`}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-8 fw-600 text-sm">
                    <Camera size={16} color="#2563eb" />
                    Photo Evidence
                  </span>
                  {imageFile && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: 3 }}
                      onClick={() => {
                        setImageFile(null);
                        setImagePreview("");
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                {imagePreview ? (
                  <>
                    <img src={imagePreview} alt="Selected issue" className="preview-thumb" />
                    <span className="text-xs muted">
                      {imageFile.name} · {formatBytes(imageFile.size)}
                    </span>
                  </>
                ) : (
                  <label className="btn btn-outline btn-sm" style={{ cursor: "pointer" }}>
                    <Upload size={14} />
                    Choose JPG / PNG / WebP
                    <input type="file" accept="image/*" hidden onChange={handleImageChange} />
                  </label>
                )}
              </div>

              {/* Video */}
              <div className={`drop-box ${videoFile ? "filled" : ""}`}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-8 fw-600 text-sm">
                    <Video size={16} color="#7c3aed" />
                    Video Clip
                  </span>
                  {videoFile && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: 3 }}
                      onClick={() => setVideoFile(null)}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                <span className="text-xs muted">
                  {videoFile
                    ? `${videoFile.name} · ${formatBytes(videoFile.size)}`
                    : "MP4 / MOV / WebM up to 50 MB · 45s max"}
                </span>
                <label className="btn btn-outline btn-sm" style={{ cursor: "pointer" }}>
                  <Upload size={14} />
                  {videoFile ? "Replace Video" : "Upload Video"}
                  <input type="file" accept="video/*" hidden onChange={handleVideoChange} />
                </label>
              </div>

              {/* Voice */}
              <div className={`drop-box ${audioFile ? "filled" : ""}`}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-8 fw-600 text-sm">
                    <Mic size={16} color="#059669" />
                    Voice Note
                  </span>
                  {audioFile && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: 3 }}
                      onClick={() => {
                        setAudioFile(null);
                        setAudioPreview("");
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                {audioPreview && (
                  <audio controls src={audioPreview} style={{ width: "100%", height: 34 }} />
                )}
                <div className="flex gap-8 flex-wrap">
                  {!recording ? (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={startRecording}
                    >
                      <Mic size={14} />
                      Record
                    </button>
                  ) : (
                    <button type="button" className="btn btn-danger btn-sm" onClick={stopRecording}>
                      <Square size={12} />
                      Stop ({recordSeconds}s)
                    </button>
                  )}
                  <label className="btn btn-ghost btn-sm" style={{ cursor: "pointer" }}>
                    <Upload size={14} />
                    Upload
                    <input type="file" accept="audio/*" hidden onChange={handleAudioChange} />
                  </label>
                </div>
                <span className="text-xs muted">
                  Auto-language detection &amp; English translation via Whisper
                </span>
              </div>

              {/* Text */}
              <div className="drop-box" style={{ borderStyle: "solid", borderColor: "var(--border)" }}>
                <label htmlFor="report-desc" className="fw-600 text-sm">
                  Text Description
                </label>
                <textarea
                  id="report-desc"
                  className="textarea"
                  placeholder="Describe hazard, nearby school/hospital, duration, safety risk..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </div>

            {/* GPS Location Picker */}
            <div className="flex-col gap-8">
              <div className="flex items-center justify-between flex-wrap gap-8">
                <div className="flex items-center gap-8">
                  <MapPin size={16} color="#2563eb" />
                  <span className="fw-600 text-sm">Location Pin (GPS)</span>
                  <span className="badge badge-neutral tabular">
                    {coords.lat.toFixed(4)}° N, {coords.lng.toFixed(4)}° E
                  </span>
                </div>
                <div className="flex items-center gap-8">
                  <label className="flex items-center gap-4 text-xs muted" style={{ cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={includeCoords}
                      onChange={(e) => setIncludeCoords(e.target.checked)}
                    />
                    Attach GPS
                  </label>
                  <button type="button" className="btn btn-outline btn-sm" onClick={useMyLocation}>
                    Use My Location
                  </button>
                </div>
              </div>
              <div className="gps-picker-map">
                <LeafletMap
                  pickerMode
                  pickerCoords={coords}
                  onPickCoords={(c) => {
                    setCoords(c);
                    setIncludeCoords(true);
                  }}
                  className="map-canvas"
                />
              </div>
              <span className="text-xs muted">Click anywhere on the map to adjust the issue pin.</span>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            <button
              type="submit"
              className="btn btn-primary btn-lg w-full"
              disabled={submitting}
            >
              {submitting && <Loader2 className="spin" size={18} />}
              Submit &amp; Run AI Analysis
            </button>
          </form>

          {/* Right Column: Live AI Pipeline Tracker */}
          <aside className="card flex-col gap-16">
            <div className="flex items-center justify-between gap-8 flex-wrap">
              <div>
                <h2 className="card-title">AI Pipeline Status</h2>
                <p className="card-subtitle">Live progress from FastAPI background worker</p>
              </div>
              {accepted ? (
                <div className="flex items-center gap-8">
                  <span className="badge badge-neutral fw-700">{accepted.tracking_code}</span>
                  {isCompleted ? (
                    <span className="badge badge-success">Completed</span>
                  ) : isFailed ? (
                    <span className="badge badge-danger">Failed</span>
                  ) : (
                    <span className="badge badge-primary pulse-dot">Processing...</span>
                  )}
                </div>
              ) : (
                <span className="badge badge-neutral">Waiting</span>
              )}
            </div>

            <div className="pipeline-list">
              {PIPELINE_STEPS.map((step, idx) => {
                let state = "pending";
                if (accepted) {
                  if (isCompleted || (activeStageIndex > idx)) state = "done";
                  else if (activeStageIndex === idx && !isFailed) state = "active";
                  else if (activeStageIndex === -1 && idx === 0) state = "active";
                }
                return (
                  <div
                    key={step.key}
                    className={`pipeline-step ${state === "active" ? "active" : ""}`}
                  >
                    <span className={`pipeline-icon ${state}`}>
                      {state === "done" ? (
                        <Check size={14} strokeWidth={3} />
                      ) : state === "active" ? (
                        <Loader2 size={13} className="spin" />
                      ) : (
                        <Circle size={8} />
                      )}
                    </span>
                    <div>
                      <div className="fw-600 text-sm">{step.label}</div>
                      <div className="muted text-xs">{step.desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {isCompleted && liveStatus && (
              <div className="alert alert-success flex-col gap-8">
                <div className="flex items-center justify-between w-full">
                  <span className="fw-700">
                    Category: {labelize(liveStatus.final_category || liveStatus.predicted_category)}
                  </span>
                  <PriorityBadge priority={liveStatus.priority} solid />
                </div>
                <div className="text-xs">
                  Severity Score: <strong>{Math.round(liveStatus.severity_score)}/100</strong> ·
                  Reports: <strong>{liveStatus.report_count}</strong>
                  {liveStatus.parent_complaint_id && " (Linked to nearby duplicate!)"}
                </div>
                <Link to={`/complaints/${accepted.id}`} className="btn btn-success btn-sm">
                  Open Full AI Analysis
                  <ArrowRight size={14} />
                </Link>
              </div>
            )}

            {isFailed && (
              <div className="alert alert-warning">
                Pipeline encountered an error and routed this issue for manual admin triage.
                <Link to={`/complaints/${accepted.id}`} style={{ textDecoration: "underline", fontWeight: 600 }}>
                  View report
                </Link>
              </div>
            )}

            {!accepted && (
              <div className="alert alert-info text-xs">
                After submission, CivicEye AI automatically detects hazards, checks for nearby
                duplicate reports within 50–75m, calculates an explainable severity score, and
                assigns the right municipal department.
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
