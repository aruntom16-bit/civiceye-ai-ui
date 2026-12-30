import React, { useEffect, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { api } from "../api/client";
import AdminLayout from "../components/AdminLayout";
import {
  CategoryDonutChart,
  DailyVolumeChart,
  HorizontalBarList,
} from "../components/Charts";
import { exportRowsCsv } from "../utils/format";

export default function AdminAnalyticsPage() {
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState(null);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      api.getAnalyticsSummary(),
      api.getAnalyticsTrends(),
      api.health().catch(() => null),
    ])
      .then(([sum, tr, hl]) => {
        setSummary(sum);
        setTrends(tr);
        setHealth(hl);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleExport = () => {
    if (!trends?.daily_volume_last_14_days) return;
    exportRowsCsv(
      "civiceye-daily-volume.csv",
      ["Date", "Complaints"],
      trends.daily_volume_last_14_days.map((d) => [d.date, d.count])
    );
  };

  const resolvedPct =
    summary && summary.total_complaints > 0
      ? Math.round((summary.resolved_complaints / summary.total_complaints) * 100)
      : 0;

  const aiRate =
    summary && summary.resolved_complaints > 0
      ? Math.round((summary.ai_verified_resolutions / summary.resolved_complaints) * 100)
      : 0;

  const slaCompliance =
    summary && summary.total_complaints > 0
      ? Math.max(
          0,
          Math.round(
            ((summary.total_complaints - summary.overdue_complaints) /
              summary.total_complaints) *
              100
          )
        )
      : 100;

  const engineEntries = health?.ai_engines ? Object.entries(health.ai_engines) : [];

  return (
    <AdminLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics &amp; City Insights</h1>
          <p className="page-subtitle">
            Real-time AI detection, SLA performance, and department resolution trends.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={handleExport}
          disabled={!trends}
        >
          <Download size={14} />
          Export CSV
        </button>
      </div>

      {error && (
        <div className="alert alert-danger" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="card empty-state">
          <Loader2 className="spin" size={24} />
          <span className="text-sm">Loading analytics...</span>
        </div>
      ) : (
        <>
          <div className="kpi-grid-4">
            <div className="kpi-card">
              <span className="kpi-label">Avg Resolution Time</span>
              <div className="flex items-center justify-between gap-8">
                <span className="kpi-value">{summary?.avg_resolution_hours ?? 0} hrs</span>
                <span className="badge badge-success">{resolvedPct}% resolved</span>
              </div>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">AI Verified Rate</span>
              <div className="flex items-center justify-between gap-8">
                <span className="kpi-value">{aiRate}%</span>
                <span className="badge badge-primary">
                  {summary?.ai_verified_resolutions ?? 0} verified
                </span>
              </div>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Duplicates Merged</span>
              <div className="flex items-center justify-between gap-8">
                <span className="kpi-value">{summary?.duplicates_merged ?? 0}</span>
                <span className="badge badge-purple">AI Grouped</span>
              </div>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">SLA Compliance</span>
              <div className="flex items-center justify-between gap-8">
                <span className="kpi-value">{slaCompliance}%</span>
                <span className="badge badge-warning">
                  {summary?.overdue_complaints ?? 0} overdue
                </span>
              </div>
            </div>
          </div>

          <div className="analytics-row-main">
            <section className="card">
              <h2 className="card-title">Daily Complaint Volume (Last 14 Days)</h2>
              <p className="card-subtitle" style={{ marginBottom: 14 }}>
                Submitted reports per UTC day
              </p>
              <DailyVolumeChart data={trends?.daily_volume_last_14_days || []} />
            </section>

            <section className="card">
              <h2 className="card-title" style={{ marginBottom: 14 }}>
                Complaints by Category
              </h2>
              <CategoryDonutChart counts={trends?.by_category || {}} />
            </section>
          </div>

          <div className="analytics-row-sub">
            <section className="card">
              <h2 className="card-title" style={{ marginBottom: 14 }}>
                Workload by Municipal Department
              </h2>
              <HorizontalBarList counts={trends?.by_department || {}} mode="department" />
            </section>

            <section className="card flex-col">
              <h2 className="card-title" style={{ marginBottom: 14 }}>
                Priority Breakdown &amp; AI Engine Health
              </h2>
              <HorizontalBarList counts={trends?.by_priority || {}} mode="priority" />
              <div className="engine-strip">
                {engineEntries.length > 0 ? (
                  engineEntries.map(([k, v]) => (
                    <span key={k} className="badge badge-success">
                      {k}: {typeof v === "object" ? v.engine || "ready" : String(v)}
                    </span>
                  ))
                ) : (
                  <span className="badge badge-neutral">
                    Database: {health?.database_connected ? "Connected" : "Unknown"}
                  </span>
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </AdminLayout>
  );
}
