import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Loader2, MapPin, PlusCircle } from "lucide-react";
import { api } from "../api/client";
import PublicNavbar from "../components/PublicNavbar";
import {
  PriorityBadge,
  SeverityMiniBar,
  VerificationBadge,
  WorkflowBadge,
} from "../components/StatusBadge";
import { formatDateTime, formatSla, labelize } from "../utils/format";

export default function MyReportsPage() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const pageSize = 15;

  useEffect(() => {
    setLoading(true);
    api
      .getMyComplaints({ page, page_size: pageSize })
      .then((res) => {
        setItems(res.items || []);
        setTotal(res.total || 0);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [page]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <PublicNavbar />
      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">My Submitted Reports</h1>
            <p className="page-subtitle">
              Track AI analysis, department routing, SLA timers, and resolution verification.
            </p>
          </div>
          <Link to="/report" className="btn btn-primary">
            <PlusCircle size={16} />
            New Report
          </Link>
        </div>

        {error && (
          <div className="alert alert-danger" style={{ marginBottom: 16 }}>
            {error}
          </div>
        )}

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Category &amp; Location</th>
                <th>Severity</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Verification</th>
                <th>SLA</th>
                <th>Submitted</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9}>
                    <div className="empty-state">
                      <Loader2 className="spin" size={20} />
                      <span className="text-xs">Loading your complaints...</span>
                    </div>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={9}>
                    <div className="empty-state">
                      <span>You haven't submitted any civic issue reports yet.</span>
                      <Link to="/report" className="btn btn-primary btn-sm">
                        Report Your First Issue
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : (
                items.map((c) => {
                  const sla = formatSla(c.sla_due_at, c.workflow_status);
                  return (
                    <tr key={c.id}>
                      <td className="fw-700 tabular">{c.tracking_code}</td>
                      <td>
                        <div className="fw-600">
                          {labelize(c.final_category || c.predicted_category || "Analyzing")}
                        </div>
                        <div className="muted text-xs flex items-center gap-4">
                          <MapPin size={12} />
                          {c.address_text || c.ward || "Location not attached"}
                        </div>
                      </td>
                      <td>
                        <SeverityMiniBar score={c.severity_score} priority={c.priority} />
                      </td>
                      <td>
                        <PriorityBadge priority={c.priority} />
                      </td>
                      <td>
                        <div className="flex items-center gap-4 flex-wrap">
                          <WorkflowBadge status={c.workflow_status} />
                          {c.parent_complaint_id && (
                            <span className="badge badge-purple">Linked</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <VerificationBadge status={c.verification_status} />
                      </td>
                      <td>
                        <span className={`badge badge-${sla.tone}`}>{sla.text}</span>
                      </td>
                      <td className="muted text-xs">{formatDateTime(c.created_at)}</td>
                      <td>
                        <Link to={`/complaints/${c.id}`} className="btn btn-outline btn-sm">
                          Details
                          <ArrowRight size={13} />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex justify-between items-center" style={{ marginTop: 16 }}>
            <span className="text-xs muted">
              Page {page} of {totalPages} ({total} total)
            </span>
            <div className="flex gap-8">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
