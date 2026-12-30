const API_ORIGIN = (import.meta.env.VITE_API_ORIGIN || "").replace(/\/$/, "");
const API_PREFIX = `${API_ORIGIN}/api/v1`;
const TOKEN_KEY = "civiceye_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function mediaUrl(path) {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${API_ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;
}

function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") sp.append(k, String(v));
  });
  const s = sp.toString();
  return s ? `?${s}` : "";
}

async function request(path, options = {}, isAbsolute = false) {
  const url = isAbsolute ? `${API_ORIGIN}${path}` : `${API_PREFIX}${path}`;
  const headers = { ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  if (options.body && !(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (typeof data.detail === "string") detail = data.detail;
      else if (Array.isArray(data.detail)) detail = data.detail.map((d) => d.msg).join(", ");
    } catch {
      // ignore non-json errors
    }
    const err = new Error(detail);
    err.status = res.status;
    throw err;
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  // Health
  health: () => request("/health", {}, true),

  // Auth
  login: (payload) =>
    request("/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  register: (payload) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  me: () => request("/auth/me"),

  // Complaints
  getMapPins: (filters) => request(`/complaints/map${buildQuery(filters)}`),
  submitComplaint: (formData) =>
    request("/complaints", { method: "POST", body: formData }),
  getMyComplaints: (params) => request(`/complaints/mine${buildQuery(params)}`),
  trackByCode: (code) =>
    request(`/complaints/track/${encodeURIComponent(code.trim().toUpperCase())}`),
  getComplaintStatus: (id) => request(`/complaints/${id}/status`),
  getComplaintDetail: (id) => request(`/complaints/${id}`),
  reopenComplaint: (id, remarks) =>
    request(`/complaints/${id}/reopen`, {
      method: "POST",
      body: JSON.stringify({ remarks }),
    }),

  // Field Staff
  getStaffTasks: () => request("/staff/tasks"),
  startTask: (id) => request(`/staff/tasks/${id}/start`, { method: "POST" }),
  resolveTask: (id, formData) =>
    request(`/staff/tasks/${id}/resolve`, { method: "POST", body: formData }),

  // Admin
  getAdminComplaints: (params) => request(`/admin/complaints${buildQuery(params)}`),
  getAdminStaff: (departmentId) =>
    request(`/admin/staff${buildQuery({ department_id: departmentId })}`),
  assignComplaint: (id, payload) =>
    request(`/admin/complaints/${id}/assign`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  updateComplaintStatus: (id, payload) =>
    request(`/admin/complaints/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  // Departments
  getDepartments: () => request("/departments"),
  createDepartment: (payload) =>
    request("/departments", { method: "POST", body: JSON.stringify(payload) }),

  // Analytics
  getAnalyticsSummary: () => request("/analytics/summary"),
  getAnalyticsTrends: () => request("/analytics/trends"),

  // Notifications
  getNotifications: (unreadOnly = false) =>
    request(`/notifications${buildQuery({ unread_only: unreadOnly ? "true" : "" })}`),
  markNotificationRead: (id) =>
    request(`/notifications/${id}/read`, { method: "PATCH" }),
};
