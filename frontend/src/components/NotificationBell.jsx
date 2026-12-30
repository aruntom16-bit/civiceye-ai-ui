import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { formatDateTime } from "../utils/format";

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const wrapRef = useRef(null);

  const load = async () => {
    if (!user) return;
    try {
      const data = await api.getNotifications(false);
      setItems(data || []);
    } catch {
      // ignore polling errors quietly
    }
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 20000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  if (!user) return null;

  const unreadCount = items.filter((n) => !n.is_read).length;
  const visible = unreadOnly ? items.filter((n) => !n.is_read) : items;

  const handleRead = async (note) => {
    if (!note.is_read) {
      try {
        await api.markNotificationRead(note.id);
        setItems((prev) =>
          prev.map((x) => (x.id === note.id ? { ...x, is_read: true } : x))
        );
      } catch {
        // ignore
      }
    }
    setOpen(false);
    if (note.complaint_id) navigate(`/complaints/${note.complaint_id}`);
  };

  return (
    <div className="popover-wrap" ref={wrapRef}>
      <button
        type="button"
        className="btn-icon"
        aria-label="Notifications"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) load();
        }}
      >
        <Bell size={18} />
        {unreadCount > 0 && <span className="icon-badge">{unreadCount}</span>}
      </button>

      {open && (
        <div className="popover-panel">
          <div className="popover-header">
            <span className="fw-700 text-sm">
              Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
            </span>
            <button
              type="button"
              className={`chip ${unreadOnly ? "active" : ""}`}
              style={{ padding: "3px 9px", fontSize: 11 }}
              onClick={() => setUnreadOnly((v) => !v)}
            >
              Unread
            </button>
          </div>
          <div className="popover-list">
            {visible.length === 0 ? (
              <div className="empty-state" style={{ padding: "28px 14px" }}>
                <CheckCheck size={20} />
                <span className="text-xs">You're all caught up.</span>
              </div>
            ) : (
              visible.map((note) => (
                <button
                  type="button"
                  key={note.id}
                  className={`notif-item ${note.is_read ? "" : "unread"}`}
                  onClick={() => handleRead(note)}
                >
                  <div className="flex justify-between items-center gap-8">
                    <span className="fw-600 text-xs">{note.title}</span>
                    <span className="muted" style={{ fontSize: 11 }}>
                      {formatDateTime(note.created_at)}
                    </span>
                  </div>
                  <span className="muted text-xs">{note.message}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
