import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Badge, EmptyState, PageHeader, StatCard } from "../components/Ui";
import type {
  Company,
  EventItem,
  NotificationItem,
  Profile,
  ReadinessScore,
  Recommendation,
  ResumeReport,
  SmartAlert
} from "../types";

type Dashboard = {
  profile: Profile | null;
  registeredEvents: EventItem[];
  eligibleCompanies: Company[];
  latestResume: ResumeReport | null;
  eventRecommendations: Recommendation[];
  companyRecommendations: Recommendation[];
  readiness: ReadinessScore;
  smartAlerts: SmartAlert[];
  notifications: NotificationItem[];
  stats: {
    upcomingEvents: number;
    eligibleCompanies: number;
    unreadNotifications: number;
    profileCompletion: number;
    resumeScore: number;
  };
};

export function DashboardPage() {
  const [data, setData] = useState<Dashboard | null>(null);

  useEffect(() => {
    api<Dashboard>("/dashboard").then(setData);
  }, []);

  if (!data) return <div className="page"><div className="card">Loading dashboard...</div></div>;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Personalized command center"
        title="Your campus and career dashboard"
        description="Track registered events, eligible drives, resume readiness, alerts, and the profile signals that shape your campus decisions."
      />

      <section className="stats-grid">
        <StatCard label="Readiness score" value={`${data.readiness.score}%`} hint={data.readiness.level} />
        <StatCard label="Profile completion" value={`${data.stats.profileCompletion}%`} hint="Used for better matches" />
        <StatCard label="Eligible companies" value={data.stats.eligibleCompanies} hint="Based on live criteria" />
        <StatCard label="Resume score" value={data.stats.resumeScore || "Not analyzed"} hint="Upload to improve" />
      </section>

      <section className="dashboard-grid">
        <article className="card span-2 readiness-card">
          <div className="section-title">
            <h2>Student readiness score</h2>
            <Badge tone={data.readiness.score >= 70 ? "success" : "warn"}>{data.readiness.level}</Badge>
          </div>
          <div className="readiness-layout">
            <div className="score-ring">{data.readiness.score}%</div>
            <div className="readiness-bars">
              {Object.entries(data.readiness.breakdown).map(([label, value]) => (
                <div className="progress-row" key={label}>
                  <span>{label}</span>
                  <div><i style={{ width: `${value}%` }} /></div>
                  <strong>{value}%</strong>
                </div>
              ))}
            </div>
          </div>
          <p><strong>Next best action:</strong> {data.readiness.nextBestAction}</p>
        </article>

        <article className="card span-2">
          <div className="section-title">
            <h2>Recommended events</h2>
            <Link to="/recommendations">View Career AI</Link>
          </div>
          <div className="item-list">
            {data.eventRecommendations.map((item) => (
              <Link className="list-item" to={`/events/${item.targetId}`} key={item.targetId}>
                <Badge tone="brand">{item.score}%</Badge>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.reason}</p>
                </div>
              </Link>
            ))}
          </div>
        </article>

        <article className="card">
          <div className="section-title">
            <h2>Recommended drives</h2>
            <Link to="/placements">Open portal</Link>
          </div>
          <div className="compact-list">
            {data.companyRecommendations.map((item) => (
              <Link to={`/placements/${item.targetId}`} key={item.targetId}>
                <strong>{item.title}</strong>
                <small>{item.score}% match · {item.eligibilityStatus}</small>
              </Link>
            ))}
          </div>
        </article>

        <article className="card">
          <h2>Alerts</h2>
          <div className="compact-list">
            {data.smartAlerts.map((alert) => (
              <Link to={alert.actionUrl?.startsWith("/notifications") ? "/dashboard" : alert.actionUrl || "/dashboard"} key={`${alert.type}-${alert.title}`}>
                <strong>{alert.title}</strong>
                <small>{alert.message}</small>
              </Link>
            ))}
            {data.notifications.map((notification) => (
              <span key={notification.id}>
                <strong>{notification.title}</strong>
                <small>{notification.message}</small>
              </span>
            ))}
          </div>
        </article>

        <article className="card">
          <div className="section-title">
            <h2>Upcoming events</h2>
            <Link to="/events">Browse</Link>
          </div>
          <div className="compact-list">
            {data.registeredEvents.map((event) => (
              <Link to={`/events/${event.id}`} key={event.id}>
                <strong>{event.title}</strong>
                <span>{new Date(event.startsAt).toLocaleDateString()} · {event.venue}</span>
              </Link>
            ))}
            {!data.registeredEvents.length && <EmptyState title="No registrations" body="Register for events that support your goals." />}
          </div>
        </article>

        <article className="card">
          <div className="section-title">
            <h2>Eligible drives</h2>
            <Link to="/placements">View drives</Link>
          </div>
          <div className="compact-list">
            {data.eligibleCompanies.map((company) => (
              <Link to={`/placements/${company.id}`} key={company.id}>
                <strong>{company.name}</strong>
                <span>{company.role} · {company.packageLpa} LPA</span>
              </Link>
            ))}
            {!data.eligibleCompanies.length && <EmptyState title="No eligible drives" body="Improve skills or update your profile to reveal matches." />}
          </div>
        </article>

        <article className="card">
          <div className="section-title">
            <h2>Resume readiness</h2>
            <Link to="/resume">Analyze</Link>
          </div>
          {data.latestResume ? (
            <div className="resume-score">
              <span>{data.latestResume.score}</span>
              <p>{data.latestResume.improvements[0]}</p>
            </div>
          ) : (
            <EmptyState title="No resume report" body="Upload a PDF to get a score and improvement checklist." />
          )}
        </article>

        <article className="card">
          <div className="section-title">
            <h2>Notifications</h2>
            <Link to="/notifications">Open</Link>
          </div>
          <div className="compact-list">
            {data.notifications.map((notification) => (
              <span key={notification.id}>
                <strong>{notification.title}</strong>
                <small>{notification.message}</small>
              </span>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
