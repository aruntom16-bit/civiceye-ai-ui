import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Eye, Loader2 } from "lucide-react";
import PublicNavbar from "../components/PublicNavbar";
import { useAuth } from "../context/AuthContext";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@civiceye.ai", pass: "Admin@123", target: "/admin/complaints" },
  { label: "Demo Citizen", email: "citizen@civiceye.ai", pass: "Citizen@123", target: "/report" },
  { label: "Roads Staff", email: "roads.staff@civiceye.ai", pass: "Staff@123", target: "/staff/tasks" },
  { label: "Water Staff", email: "water.staff@civiceye.ai", pass: "Staff@123", target: "/staff/tasks" },
];

export default function AuthPage({ mode = "login" }) {
  const [isRegister, setIsRegister] = useState(mode === "register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from;

  const routeByRole = (user) => {
    if (redirectTo) return navigate(redirectTo, { replace: true });
    if (user.role === "admin") return navigate("/admin/complaints", { replace: true });
    if (user.role === "staff") return navigate("/staff/tasks", { replace: true });
    return navigate("/report", { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const user = isRegister
        ? await register(name, email, password)
        : await login(email, password);
      routeByRole(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const quickFill = (acct) => {
    setIsRegister(false);
    setEmail(acct.email);
    setPassword(acct.pass);
    setError("");
  };

  return (
    <div>
      <PublicNavbar />
      <main className="auth-page">
        <div className="auth-card">
          <div className="flex flex-col items-center gap-8" style={{ textAlign: "center", marginBottom: 24 }}>
            <span className="brand-mark" style={{ width: 42, height: 42 }}>
              <Eye size={22} />
            </span>
            <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em" }}>
              {isRegister ? "Create Citizen Account" : "Sign in to CivicEye AI"}
            </h1>
            <p className="muted text-sm">
              {isRegister
                ? "Report civic issues with photo, video, voice, or text."
                : "Access citizen reporting, field staff verification, or admin triage."}
            </p>
          </div>

          <div className="segmented w-full" style={{ marginBottom: 20 }}>
            <button
              type="button"
              style={{ flex: 1 }}
              className={!isRegister ? "active" : ""}
              onClick={() => {
                setIsRegister(false);
                setError("");
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              style={{ flex: 1 }}
              className={isRegister ? "active" : ""}
              onClick={() => {
                setIsRegister(true);
                setError("");
              }}
            >
              Register
            </button>
          </div>

          <form className="flex-col gap-16" onSubmit={handleSubmit}>
            {isRegister && (
              <div className="field">
                <label className="label" htmlFor="auth-name">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  className="input"
                  required
                  minLength={2}
                  placeholder="Priya Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}

            <div className="field">
              <label className="label" htmlFor="auth-email">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                className="input"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="field">
              <label className="label" htmlFor="auth-pass">
                Password
              </label>
              <input
                id="auth-pass"
                type="password"
                className="input"
                required
                minLength={isRegister ? 6 : 1}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            <button type="submit" className="btn btn-primary btn-lg w-full" disabled={busy}>
              {busy && <Loader2 className="spin" size={16} />}
              {isRegister ? "Create Account" : "Sign In"}
            </button>
          </form>

          <div style={{ marginTop: 22, paddingTop: 18, borderTop: "1px solid var(--border)" }}>
            <div className="label">Quick-fill seeded demo accounts</div>
            <div className="demo-grid">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  type="button"
                  key={acct.email}
                  className="demo-btn"
                  onClick={() => quickFill(acct)}
                >
                  <div>{acct.label}</div>
                  <div className="muted" style={{ fontSize: 10.5, fontWeight: 400 }}>
                    {acct.email}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
