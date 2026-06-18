import { useEffect, useState } from "react";
import { api } from "../api";
import { PageHeader, StatCard } from "../components/Ui";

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
  engagement: {
    registrationsPerEvent: number;
    applicationsPerCompany: number;
  };
};

export function AdminPage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);

  useEffect(() => {
    api<Analytics>("/admin/analytics").then(setAnalytics);
  }, []);

  if (!analytics) return <div className="page"><div className="card">Loading analytics...</div></div>;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Admin analytics"
        title="CampusConnect AI platform health"
        description="Monitor users, opportunity engagement, most popular events, applied companies, and common student skills."
      />

      <section className="stats-grid">
        <StatCard label="Users" value={analytics.totals.users} />
        <StatCard label="Events" value={analytics.totals.events} />
        <StatCard label="Registrations" value={analytics.totals.registrations} />
        <StatCard label="Companies" value={analytics.totals.companies} />
        <StatCard label="Applications" value={analytics.totals.applications} />
      </section>

      <section className="dashboard-grid">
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
