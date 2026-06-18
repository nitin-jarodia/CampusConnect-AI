import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Badge, EmptyState, PageHeader } from "../components/Ui";
import type { NotificationItem } from "../types";

export function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  async function load() {
    const data = await api<{ notifications: NotificationItem[] }>("/notifications");
    setNotifications(data.notifications);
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

      <section className="card">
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
