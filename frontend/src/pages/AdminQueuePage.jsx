import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2, Search, X } from "lucide-react";
import { api } from "../api/client";
import AdminLayout from "../components/AdminLayout";
import {
  PriorityBadge,
  SeverityMiniBar,
  WorkflowBadge,
} from "../components/StatusBadge";
import {
  CATEGORIES,
  PRIORITIES,
  WORKFLOW_STATUSES,
  formatSla,
  labelize,
} from "../utils/format";

export default function AdminQueuePage() {
  const [searchParams] = useSearchParams();
  const [summary, setSummary] = useState(null);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [departments, setDepartments] = useState([]);
  const [staffList, setStaffList] = useState([]);

  // Filters
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "");
  const [departmentId, setDepartmentId] = useState("");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("severity_desc");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Slide-over drawer state
  const [drawerItem, setDrawerItem] = useState(null);
  const [assignDeptId, setAssignDeptId] = useState("");
  const [assignStaffId, setAssignStaffId] = useState("");
  const [assignCategory, setAssignCategory] = useState("");
  const [assignStatus, setAssignStatus] = useState("");
  const [assignRemarks, setAssignRemarks] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const s = searchParams.get("status") || "";
    setStatusFilter(s);
    setPage(1);
  }, [searchParams]);

  const loadMeta = async () => {
    try {
      const [sum, depts, st] = await Promise.all([
        api.getAnalyticsSummary(),
        api.getDepartments(),
        api.getAdminStaff(),
      ]);
      setSummary(sum);
      setDepartments(depts || []);
      setStaffList(st || []);
    } catch {
      // surfaced in table error if critical
    }
  };

  const loadComplaints = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.getAdminComplaints({
        category,
        priority,
        status: statusFilter,
        department_id: departmentId,
        overdue: overdueOnly ? "true" : "",
        search: search.trim(),
        sort_by: sortBy,
        page,
        page_size: 20,
      });
      setItems(res.items || []);
      setTotal(res.total || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMeta();
  }, []);

  useEffect(() => {
    const t = setTimeout(loadComplaints, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, priority, statusFilter, departmentId, overdueOnly, search, sortBy, page]);

  const openDrawer = (item) => {
    setDrawerItem(item);
    setAssignDeptId(item.department_id ? String(item.department_id) : "");
    setAssignStaffId(item.assigned_staff_id ? String(item.assigned_staff_id) : "");
    setAssignCategory(item.final_category || item.predicted_category || "");
    setAssignStatus(item.workflow_status);
    setAssignRemarks("");
  };

  const handleAssignSave = async (e) => {
    e.preventDefault();
    if (!drawerItem) return;
    setSaving(true);
    setError("");
    try {
      await api.assignComplaint(drawerItem.id, {
        department_id: assignDeptId ? Number(assignDeptId) : null,
        assigned_staff_id: assignStaffId ? Number(assignStaffId) : null,
        final_category: assignCategory || null,
        remarks: assignRemarks.trim() || undefined,
      });
      if (assignStatus && assignStatus !== drawerItem.workflow_status && assignStatus !== "assigned") {
        await api.updateComplaintStatus(drawerItem.id, {
          workflow_status: assignStatus,
          remarks: assignRemarks.trim() || undefined,
        });
      }
      setDrawerItem(null);
      await Promise.all([loadComplaints(), loadMeta()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const filteredStaff = assignDeptId
    ? staffList.filter((s) => String(s.department_id) === assignDeptId)
    : staffList;

  const triageCount = items.filter((i) => i.workflow_status === "needs_manual_triage").length;
  const totalPages = Math.max(1, Math.ceil(total / 20));

  return (
    <AdminLayout triageCount={triageCount}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Complaints Operations Queue</h1>
          <p className="page-subtitle">
            Monitor severity scores, SLA compliance, duplicates &amp; department dispatch.
          </p>
        </div>
        <div className="flex items-center gap-8">
          <div className="search-input-wrap" style={{ width: 260 }}>
            <Search size={15} />
            <input
              className="input"
              placeholder="Search code, address, ward..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <Link to="/admin/departments" className="btn btn-primary btn-sm">
            + Departments
          </Link>
        </div>
      </div>

      {/* KPI Summary Row */}
      <div className="kpi-grid-5">
        <div className="kpi-card">
          <span className="kpi-label">Total Complaints</span>
          <span className="kpi-value">{summary?.total_complaints ?? "—"}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Open / Triage</span>
          <span className="kpi-value">{summary?.open_complaints ?? "—"}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Overdue SLA</span>
          <span className="kpi-value" style={{ color: "var(--danger)" }}>
            {summary?.overdue_complaints ?? "—"}
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Duplicates Merged</span>
          <span className="kpi-value" style={{ color: "var(--purple)" }}>
            {summary?.duplicates_merged ?? "—"}
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">AI Verified Fixes</span>
          <span className="kpi-value" style={{ color: "var(--success)" }}>
            {summary?.ai_verified_resolutions ?? "—"}
          </span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="filter-bar">
        <div className="flex items-center gap-8 flex-wrap">
          <select
            className="select"
            style={{ width: "auto" }}
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Category: All</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ width: "auto" }}
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Priority: All</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {labelize(p)}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ width: "auto" }}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Status: All</option>
            {WORKFLOW_STATUSES.map((s) => (
              <option key={s} value={s}>
                {labelize(s)}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ width: "auto" }}
            value={departmentId}
            onChange={(e) => {
              setDepartmentId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Department: All</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            className={`chip danger ${overdueOnly ? "active" : ""}`}
            onClick={() => {
              setOverdueOnly((v) => !v);
              setPage(1);
            }}
          >
            Overdue Only
          </button>
        </div>

        <select
          className="select"
          style={{ width: "auto" }}
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
        >
          <option value="severity_desc">Sort: Severity ↓</option>
          <option value="sla_asc">Sort: SLA Due Soonest</option>
          <option value="reports_desc">Sort: Most Reports</option>
          <option value="created_desc">Sort: Newest</option>
          <option value="created_asc">Sort: Oldest</option>
        </select>
      </div>

      {error && (
        <div className="alert alert-danger" style={{ marginBottom: 14 }}>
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
              <th>Reports</th>
              <th>Department</th>
              <th>Status</th>
              <th>SLA Timer</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8}>
                  <div className="empty-state">
                    <Loader2 className="spin" size={20} />
                    <span className="text-xs">Loading queue...</span>
                  </div>
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={8}>
                  <div className="empty-state">
                    <span className="text-sm">No complaints match your filters.</span>
                  </div>
                </td>
              </tr>
            ) : (
              items.map((c) => {
                const sla = formatSla(c.sla_due_at, c.workflow_status);
                return (
                  <tr
                    key={c.id}
                    className={drawerItem?.id === c.id ? "selected" : ""}
                  >
                    <td className="fw-700 tabular">{c.tracking_code}</td>
                    <td>
                      <div className="fw-600">
                        {labelize(c.final_category || c.predicted_category || "Unclassified")}
                      </div>
                      <div className="muted text-xs">
                        {c.address_text || c.ward || "No address"}
                      </div>
                    </td>
                    <td>
                      <div className="flex-col gap-4">
                        <SeverityMiniBar score={c.severity_score} priority={c.priority} />
                        <PriorityBadge priority={c.priority} />
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-purple tabular">×{c.report_count}</span>
                    </td>
                    <td className="text-xs fw-500">{c.department_name || "Unassigned"}</td>
                    <td>
                      <WorkflowBadge status={c.workflow_status} />
                    </td>
                    <td>
                      <span className={`badge badge-${sla.tone}`}>{sla.text}</span>
                    </td>
                    <td>
                      <div className="flex gap-8">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => openDrawer(c)}
                        >
                          Assign
                        </button>
                        <Link to={`/complaints/${c.id}`} className="btn btn-outline btn-sm">
                          View
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex justify-between items-center" style={{ marginTop: 14 }}>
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
              Prev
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

      {/* Slide-over Assignment Drawer */}
      {drawerItem && (
        <div className="drawer-backdrop" onClick={() => setDrawerItem(null)}>
          <form
            className="drawer-panel"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAssignSave}
          >
            <div className="flex justify-between items-center">
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 800 }}>
                  Assign {drawerItem.tracking_code}
                </h2>
                <p className="muted text-xs">
                  Severity {Math.round(drawerItem.severity_score)}/100 ·{" "}
                  {labelize(drawerItem.priority)}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setDrawerItem(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="field">
              <label className="label">Category Override</label>
              <select
                className="select"
                value={assignCategory}
                onChange={(e) => setAssignCategory(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="label">Department</label>
              <select
                className="select"
                value={assignDeptId}
                onChange={(e) => {
                  setAssignDeptId(e.target.value);
                  setAssignStaffId("");
                }}
              >
                <option value="">Select department...</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="label">Field Staff</label>
              <select
                className="select"
                value={assignStaffId}
                onChange={(e) => setAssignStaffId(e.target.value)}
              >
                <option value="">Select field officer...</option>
                {filteredStaff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {s.department_name || "General"}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="label">Workflow Status</label>
              <select
                className="select"
                value={assignStatus}
                onChange={(e) => setAssignStatus(e.target.value)}
              >
                {WORKFLOW_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {labelize(s)}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="label">Remarks</label>
              <textarea
                className="textarea"
                placeholder="Add dispatch instructions or override reason..."
                value={assignRemarks}
                onChange={(e) => setAssignRemarks(e.target.value)}
              />
            </div>

            <div className="flex gap-8" style={{ marginTop: "auto" }}>
              <button
                type="submit"
                className="btn btn-primary w-full"
                disabled={saving}
              >
                {saving && <Loader2 className="spin" size={15} />}
                Assign &amp; Notify Team
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
