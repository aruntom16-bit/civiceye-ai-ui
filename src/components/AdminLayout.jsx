import React, { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Building2,
  ClipboardList,
  Eye,
  LogOut,
  Map,
  ShieldAlert,
  Wrench,
} from "lucide-react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function AdminLayout({ children, triageCount = 0 }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [health, setHealth] = useState(null);

  useEffect(() => {
    api
      .health()
      .then(setHealth)
      .catch(() => setHealth({ database_connected: false, status: "offline" }));
  }, []);

  const online = Boolean(health?.database_connected);

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/admin/complaints" className="sidebar-brand">
          <span className="brand-mark">
            <Eye size={19} />
          </span>
          <div>
            <div className="sidebar-brand-title">CivicEye AI</div>
            <div className="sidebar-brand-sub">Admin Console</div>
          </div>
        </Link>

        <nav className="sidebar-nav">
          <NavLink
            to="/admin/complaints"
            end
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
          >
            <span className="sidebar-link-main">
              <ClipboardList size={17} />
              Complaints Queue
            </span>
          </NavLink>
          <NavLink
            to="/admin/complaints?status=needs_manual_triage"
            className="sidebar-link"
          >
            <span className="sidebar-link-main">
              <ShieldAlert size={17} />
              Manual Triage
            </span>
            {triageCount > 0 && <span className="sidebar-badge">{triageCount}</span>}
          </NavLink>
          <NavLink
            to="/admin/analytics"
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
          >
            <span className="sidebar-link-main">
              <BarChart3 size={17} />
              Analytics & Trends
            </span>
          </NavLink>
          <NavLink
            to="/admin/departments"
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
          >
            <span className="sidebar-link-main">
              <Building2 size={17} />
              Departments & Staff
            </span>
          </NavLink>
          <NavLink to="/staff/tasks" className="sidebar-link">
            <span className="sidebar-link-main">
              <Wrench size={17} />
              Field Staff View
            </span>
          </NavLink>
          <NavLink to="/" className="sidebar-link">
            <span className="sidebar-link-main">
              <Map size={17} />
              Live City Map
            </span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="health-chip">
            <span className={`status-dot ${online ? "online" : "offline"}`} />
            <span>{online ? "DB & AI Engines Ready" : "Backend Offline"}</span>
          </div>
          <div className="flex items-center justify-between" style={{ padding: "0 6px" }}>
            <div style={{ minWidth: 0 }}>
              <div className="text-xs fw-600" style={{ color: "#fff" }}>
                {user?.name || "Admin"}
              </div>
              <div className="text-xs" style={{ color: "#94a3b8", fontSize: 11 }}>
                {user?.email}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ color: "#cbd5e1", padding: 6 }}
              title="Sign out"
              onClick={() => {
                logout();
                navigate("/login");
              }}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <main className="admin-main">{children}</main>
    </div>
  );
}
