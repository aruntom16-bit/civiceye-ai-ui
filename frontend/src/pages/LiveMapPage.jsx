import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Filter, MapPin, Search, X } from "lucide-react";
import { api } from "../api/client";
import LeafletMap from "../components/LeafletMap";
import PublicNavbar from "../components/PublicNavbar";
import { PriorityBadge, WorkflowBadge } from "../components/StatusBadge";
import { CATEGORIES, PRIORITIES, labelize } from "../utils/format";

export default function LiveMapPage() {
  const navigate = useNavigate();
  const [pins, setPins] = useState([]);
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [heatmap, setHeatmap] = useState(true);
  const [selectedPin, setSelectedPin] = useState(null);
  const [trackCode, setTrackCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api
      .getMapPins({ category, priority, status: statusFilter })
      .then((data) => {
        if (!active) return;
        setPins(data || []);
        if (selectedPin && !data?.some((p) => p.id === selectedPin.id)) {
          setSelectedPin(null);
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, priority, statusFilter]);

  const stats = useMemo(() => {
    const activeCount = pins.filter((p) => p.workflow_status !== "resolved").length;
    const criticalCount = pins.filter((p) => p.priority === "critical").length;
    const resolvedCount = pins.filter((p) => p.workflow_status === "resolved").length;
    return { activeCount, criticalCount, resolvedCount };
  }, [pins]);

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    const cleaned = trackCode.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/track/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div>
      <PublicNavbar />

      <section className="hero-banner">
        <h1 className="hero-title">AI-Powered Multimodal Civic Issue Reporting</h1>
        <p className="hero-subtitle">
          Report potholes, garbage, water leaks &amp; drainage hazards with Photo, Video, Voice,
          or Text.
        </p>
        <form className="hero-search" onSubmit={handleTrackSubmit}>
          <Search size={18} color="#94a3b8" />
          <input
            type="text"
            placeholder="Enter tracking code (e.g. CE-2026-0001)..."
            value={trackCode}
            onChange={(e) => setTrackCode(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            Track
          </button>
        </form>
      </section>

      <section className="map-stage">
        <LeafletMap
          pins={pins}
          heatmap={heatmap}
          selectedId={selectedPin?.id || null}
          onSelectPin={setSelectedPin}
        />

        <aside className="map-filter-panel">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-8 fw-700 text-sm">
              <Filter size={15} />
              Filter Civic Issues
            </span>
            {(category || priority || statusFilter) && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ padding: "2px 6px" }}
                onClick={() => {
                  setCategory("");
                  setPriority("");
                  setStatusFilter("");
                }}
              >
                Reset
              </button>
            )}
          </div>

          <div className="field">
            <span className="label">Category</span>
            <div className="flex flex-wrap gap-8">
              <button
                type="button"
                className={`chip ${category === "" ? "active" : ""}`}
                onClick={() => setCategory("")}
              >
                All
              </button>
              {CATEGORIES.map((c) => (
                <button
                  type="button"
                  key={c.value}
                  className={`chip ${category === c.value ? "active" : ""}`}
                  onClick={() => setCategory(category === c.value ? "" : c.value)}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="label">Priority</span>
            <div className="flex flex-wrap gap-8">
              {PRIORITIES.map((p) => (
                <button
                  type="button"
                  key={p}
                  className={`chip ${priority === p ? "active" : ""}`}
                  onClick={() => setPriority(priority === p ? "" : p)}
                >
                  {labelize(p)}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label className="label" htmlFor="map-status">
              Status
            </label>
            <select
              id="map-status"
              className="select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Active</option>
              <option value="open">Open</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="needs_manual_triage">Needs Manual Triage</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          <label className="toggle-row">
            <span>Heatmap Overlay</span>
            <button
              type="button"
              className={`toggle ${heatmap ? "on" : ""}`}
              aria-pressed={heatmap}
              onClick={() => setHeatmap((v) => !v)}
            />
          </label>

          {error && <div className="alert alert-danger text-xs">{error}</div>}
          {!loading && pins.length === 0 && !error && (
            <div className="text-xs muted">
              No geo-pinned issues match these filters yet. Submit a report with GPS to see it here!
            </div>
          )}
        </aside>

        {selectedPin && (
          <div className="map-popup-card">
            <div className="flex items-center justify-between gap-8">
              <div className="flex items-center gap-8">
                <PriorityBadge priority={selectedPin.priority} solid />
                <span className="fw-700 text-xs tabular">
                  {Math.round(selectedPin.severity_score)}/100
                </span>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ padding: 4 }}
                onClick={() => setSelectedPin(null)}
                aria-label="Close popup"
              >
                <X size={15} />
              </button>
            </div>
            <div>
              <div className="fw-700 text-sm">
                {selectedPin.tracking_code} · {labelize(selectedPin.category || "unclassified")}
              </div>
              <div className="flex items-center gap-4 muted text-xs" style={{ marginTop: 4 }}>
                <MapPin size={13} />
                <span>{selectedPin.address_text || `${selectedPin.latitude.toFixed(4)}, ${selectedPin.longitude.toFixed(4)}`}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-8 items-center">
              <WorkflowBadge status={selectedPin.workflow_status} />
              <span className="badge badge-purple">
                {selectedPin.report_count}{" "}
                {selectedPin.report_count === 1 ? "Report" : "Reports"}
              </span>
            </div>
            <Link
              to={`/track/${encodeURIComponent(selectedPin.tracking_code)}`}
              className="btn btn-primary btn-sm"
            >
              View AI Analysis
              <ArrowRight size={14} />
            </Link>
          </div>
        )}

        <div className="map-stats-pill">
          <span className="muted tabular">{stats.activeCount} Active Issues</span>
          <span style={{ color: "#ef4444" }} className="tabular">
            {stats.criticalCount} Critical
          </span>
          <span style={{ color: "#059669" }} className="tabular">
            {stats.resolvedCount} Resolved
          </span>
        </div>
      </section>
    </div>
  );
}
