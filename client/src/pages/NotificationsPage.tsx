import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Badge, EmptyState, PageHeader } from "../components/Ui";
import type { NotificationItem, SmartAlert } from "../types";

export function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [smartAlerts, setSmartAlerts] = useState<SmartAlert[]>([]);

  async function load() {
    const data = await api<{ notifications: NotificationItem[]; smartAlerts: SmartAlert[] }>("/notifications");
    setNotifications(data.notifications);
    setSmartAlerts(data.smartAlerts);
  }

  useEffect(() => {
    load();
  }, []);

  async function markRead(id: string) {
    await api(`/notifications/${id}/read`, { method: "PATCH" });
    load();
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Notification center"
        title="Stay ahead of campus deadlines"
        description="Event reminders, placement alerts, resume updates, and announcements are kept in one place."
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
