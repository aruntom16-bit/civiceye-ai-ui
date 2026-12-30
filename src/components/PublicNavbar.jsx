import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Eye, LogOut, PlusCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { initials } from "../utils/format";
import NotificationBell from "./NotificationBell";

export default function PublicNavbar({ staffPortal = false }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="navbar">
      <div className="flex items-center gap-12">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Eye size={19} />
          </span>
          <span>CivicEye AI</span>
        </Link>
        {staffPortal && <span className="brand-pill">Field Staff Portal</span>}
      </div>

      <nav className="nav-links" aria-label="Main navigation">
        <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
          Live Map
        </NavLink>
        <NavLink to="/report" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
          Report Issue
        </NavLink>
        {user && (
          <NavLink
            to="/my-reports"
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          >
            My Reports
          </NavLink>
        )}
        {user && (user.role === "staff" || user.role === "admin") && (
          <NavLink
            to="/staff/tasks"
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          >
            Field Tasks
          </NavLink>
        )}
        {user && user.role === "admin" && (
          <NavLink
            to="/admin/complaints"
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          >
            Admin Console
          </NavLink>
        )}
      </nav>

      <div className="nav-actions">
        <NotificationBell />
        {user ? (
          <>
            <div className="user-chip" title={`${user.email} (${user.role})`}>
              <span className="user-avatar">{initials(user.name)}</span>
              <span>{user.name}</span>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout} title="Sign out">
              <LogOut size={15} />
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="btn btn-ghost btn-sm">
              Sign In
            </Link>
            <Link to="/report" className="btn btn-primary btn-sm">
              <PlusCircle size={15} />
              Report Issue
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
