import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Badge, EmptyState, PageHeader } from "../components/Ui";
import type { NotificationItem, SmartAlert } from "../types";

export function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [smartAlerts, setSmartAlerts] = useState<SmartAlert[]>([]);
  const [category, setCategory] = useState("");

  async function load() {
    const params = category ? `?category=${category}` : "";
    const data = await api<{ notifications: NotificationItem[]; smartAlerts: SmartAlert[] }>(`/notifications${params}`);
    setNotifications(data.notifications);
    setSmartAlerts(data.smartAlerts);
  }

  useEffect(() => {
    load();
  }, [category]);

  async function markRead(id: string) {
    await api(`/notifications/${id}/read`, { method: "PATCH" });
    load();
  }

  async function markAllRead() {
    await api("/notifications/read-all", { method: "PATCH" });
    load();
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Notification center"
        title="Stay ahead of campus deadlines"
        description="Event reminders, placement alerts, resume updates, and announcements are kept in one place."
        actions={
          <>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">All categories</option>
              <option value="EVENT">Events</option>
              <option value="PLACEMENT">Placements</option>
              <option value="RESUME">Resume</option>
              <option value="ANNOUNCEMENT">Announcements</option>
              <option value="SYSTEM">System</option>
            </select>
            <button className="secondary-button" onClick={markAllRead}>Mark all read</button>
          </>
        }
      />

      <section className="dashboard-grid">
        <article className="card span-2">
          <h2>Smart deadline and readiness alerts</h2>
          <div className="item-list">
            {smartAlerts.map((alert) => (
              <Link className="list-item notification-item" to={alert.actionUrl || "/dashboard"} key={`${alert.type}-${alert.title}`}>
                <Badge tone={alert.priority === "High" ? "warn" : "brand"}>{alert.priority}</Badge>
                <div>
                  <h3>{alert.title}</h3>
                  <p>{alert.message}</p>
                </div>
              </Link>
            ))}
          </div>
          {!smartAlerts.length && <EmptyState title="No urgent alerts" body="No deadline or readiness risks need attention right now." />}
        </article>

        <article className="card">
          <h2>Notification habits</h2>
          <p>Smart alerts are generated from profile readiness, resume score, placement deadlines, and upcoming events.</p>
        </article>
      </section>

      <section className="card">
        <h2>In-app notifications</h2>
        <div className="item-list">
          {notifications.map((notification) => (
            <div className="list-item notification-item" key={notification.id}>
              <Badge tone={notification.read ? "neutral" : "brand"}>{notification.type}</Badge>
              <div>
                <h3>{notification.title}</h3>
                <p>{notification.message}</p>
                {notification.actionUrl && <Link to={notification.actionUrl}>Open related item</Link>}
              </div>
              {!notification.read && <button className="secondary-button" onClick={() => markRead(notification.id)}>Mark read</button>}
            </div>
          ))}
        </div>
        {!notifications.length && <EmptyState title="No notifications" body="You are all caught up." />}
      </section>
    </div>
  );
}
