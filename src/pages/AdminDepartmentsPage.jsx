import React, { useEffect, useState } from "react";
import { Building2, Clock, Loader2, Mail, PlusCircle, Users } from "lucide-react";
import { api } from "../api/client";
import AdminLayout from "../components/AdminLayout";

export default function AdminDepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [slaHours, setSlaHours] = useState(48);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [depts, st] = await Promise.all([api.getDepartments(), api.getAdminStaff()]);
      setDepartments(depts || []);
      setStaff(st || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api.createDepartment({
        name: name.trim(),
        code: code.trim().toUpperCase(),
        contact_email: email.trim(),
        default_sla_hours: Number(slaHours),
      });
      setName("");
      setCode("");
      setEmail("");
      setSlaHours(48);
      setShowCreate(false);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Departments &amp; Field Staff</h1>
          <p className="page-subtitle">
            Manage municipal routing units, default SLA targets &amp; staff directory.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setShowCreate((v) => !v)}
        >
          <PlusCircle size={15} />
          {showCreate ? "Cancel" : "New Department"}
        </button>
      </div>

      {error && (
        <div className="alert alert-danger" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      {showCreate && (
        <form
          className="card flex-col gap-16"
          style={{ marginBottom: 20 }}
          onSubmit={handleCreate}
        >
          <h2 className="card-title">Create Department</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
            <div className="field">
              <label className="label">Department Name</label>
              <input
                className="input"
                required
                placeholder="Street Lighting Dept"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="label">Code</label>
              <input
                className="input"
                required
                placeholder="LIGHTING"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="label">Contact Email</label>
              <input
                type="email"
                className="input"
                required
                placeholder="lighting@civiceye.ai"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="label">Default SLA (hours)</label>
              <input
                type="number"
                className="input"
                min={1}
                max={720}
                value={slaHours}
                onChange={(e) => setSlaHours(e.target.value)}
              />
            </div>
          </div>
          <div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              {saving && <Loader2 className="spin" size={14} />}
              Save Department
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="card empty-state">
          <Loader2 className="spin" size={22} />
        </div>
      ) : (
        <div className="flex-col gap-24">
          <div className="dept-grid">
            {departments.map((d) => {
              const members = staff.filter((s) => s.department_id === d.id);
              return (
                <div className="card flex-col gap-12" key={d.id}>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-8 fw-700 text-sm">
                      <Building2 size={16} color="#2563eb" />
                      {d.name}
                    </span>
                    <span className="badge badge-primary">{d.code}</span>
                  </div>
                  <div className="flex items-center gap-8 muted text-xs">
                    <Mail size={13} />
                    {d.contact_email}
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-4 muted">
                      <Clock size={13} />
                      SLA: <strong>{d.default_sla_hours}h</strong>
                    </span>
                    <span className="flex items-center gap-4 muted">
                      <Users size={13} />
                      <strong>{members.length}</strong> staff
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div>
            <h2 className="card-title" style={{ marginBottom: 12 }}>
              Field Staff Directory ({staff.length})
            </h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Role</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((s) => (
                    <tr key={s.id}>
                      <td className="tabular muted">#{s.id}</td>
                      <td className="fw-600">{s.name}</td>
                      <td className="muted">{s.email}</td>
                      <td>{s.department_name || "Unassigned"}</td>
                      <td>
                        <span className="badge badge-primary">{s.role}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
