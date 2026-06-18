import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import { Badge, PageHeader, StatCard } from "../components/Ui";

type Analytics = {
  totals: {
    users: number;
    events: number;
    registrations: number;
    companies: number;
    applications: number;
  };
  popularEvents: { id: string; title: string; registrations: number }[];
  popularCompanies: { id: string; name: string; applications: number }[];
  commonSkills: { skill: string; count: number }[];
  roleDashboard:
    | {
        type: "ORGANIZER";
        myEvents: { id: string; title: string; seats: number; registrations: number; attendanceMarked: number; fillRate: number }[];
        nextAction: string;
      }
    | {
        type: "PLACEMENT_ADMIN";
        drives: { id: string; name: string; role: string; applications: number; eligibleStudents: number; deadline: string }[];
        topRisks: string[];
      }
    | {
        type: "SUPER_ADMIN";
        readinessBands: { ready: number; nearlyReady: number; needsWork: number };
        moderationQueue: number;
      };
  engagement: {
    registrationsPerEvent: number;
    applicationsPerCompany: number;
  };
};

export function AdminPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<Analytics | null>(null);

  useEffect(() => {
    api<Analytics>("/admin/analytics").then(setAnalytics);
  }, []);

  if (!analytics) return <div className="page"><div className="card">Loading analytics...</div></div>;

  return (
    <div className="page">
      <PageHeader
        eyebrow={`${user?.role.replace("_", " ")} dashboard`}
        title="CampusConnect AI operations"
        description="Role-aware insights for event organizers, placement teams, and super admins."
      />

      <section className="stats-grid">
        <StatCard label="Users" value={analytics.totals.users} />
        <StatCard label="Events" value={analytics.totals.events} />
        <StatCard label="Registrations" value={analytics.totals.registrations} />
        <StatCard label="Companies" value={analytics.totals.companies} />
        <StatCard label="Applications" value={analytics.totals.applications} />
      </section>

      <section className="dashboard-grid">
        {analytics.roleDashboard.type === "ORGANIZER" && (
          <article className="card span-2">
            <div className="section-title">
              <h2>Organizer event control</h2>
              <Badge tone="brand">Registrations + attendance</Badge>
            </div>
            <div className="item-list">
              {analytics.roleDashboard.myEvents.map((event) => (
                <div className="list-item" key={event.id}>
                  <div>
                    <h3>{event.title}</h3>
                    <p>{event.registrations}/{event.seats} seats filled · {event.attendanceMarked} attendance marked</p>
                  </div>
                  <Badge tone={event.fillRate > 80 ? "success" : "neutral"}>{event.fillRate}% fill</Badge>
                </div>
              ))}
            </div>
            <p>{analytics.roleDashboard.nextAction}</p>
          </article>
        )}

        {analytics.roleDashboard.type === "PLACEMENT_ADMIN" && (
          <article className="card span-2">
            <div className="section-title">
              <h2>Placement drive command center</h2>
              <Badge tone="brand">Eligible vs applied</Badge>
            </div>
            <div className="item-list">
              {analytics.roleDashboard.drives.map((drive) => (
                <div className="list-item" key={drive.id}>
                  <div>
                    <h3>{drive.name} · {drive.role}</h3>
                    <p>{drive.eligibleStudents} eligible students · {drive.applications} applications · deadline {new Date(drive.deadline).toLocaleDateString()}</p>
                  </div>
                  <Badge tone={drive.applications ? "success" : "warn"}>{drive.applications ? "Active" : "Needs push"}</Badge>
                </div>
              ))}
            </div>
          </article>
        )}

        {analytics.roleDashboard.type === "SUPER_ADMIN" && (
          <article className="card span-2">
            <div className="section-title">
              <h2>Platform readiness bands</h2>
              <Badge tone="brand">{analytics.roleDashboard.moderationQueue} drafts</Badge>
            </div>
            <div className="stats-grid mini-stats">
              <StatCard label="Ready" value={analytics.roleDashboard.readinessBands.ready} />
              <StatCard label="Nearly ready" value={analytics.roleDashboard.readinessBands.nearlyReady} />
              <StatCard label="Needs work" value={analytics.roleDashboard.readinessBands.needsWork} />
            </div>
          </article>
        )}

        <article className="card">
          <h2>Most popular events</h2>
          <div className="compact-list">
            {analytics.popularEvents.map((event) => <span key={event.id}><strong>{event.title}</strong><small>{event.registrations} registrations</small></span>)}
          </div>
        </article>
        <article className="card">
          <h2>Most applied companies</h2>
          <div className="compact-list">
            {analytics.popularCompanies.map((company) => <span key={company.id}><strong>{company.name}</strong><small>{company.applications} applications</small></span>)}
          </div>
        </article>
        <article className="card">
          <h2>Common skills</h2>
          <div className="timeline">
            {analytics.commonSkills.map((skill) => <span key={skill.skill}>{skill.skill}: {skill.count} students</span>)}
          </div>
        </article>
        <article className="card">
          <h2>Engagement</h2>
          <p>{analytics.engagement.registrationsPerEvent} registrations per event</p>
          <p>{analytics.engagement.applicationsPerCompany} applications per company</p>
        </article>
      </section>
    </div>
  );
}
