import { FormEvent, useEffect, useState } from "react";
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
  const [organizerEvents, setOrganizerEvents] = useState<any[]>([]);
  const [placementDrives, setPlacementDrives] = useState<any[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const data = await api<Analytics>("/admin/analytics");
    setAnalytics(data);
    if (user?.role === "ORGANIZER" || user?.role === "SUPER_ADMIN") {
      api<{ events: any[] }>("/admin/organizer/events").then((result) => setOrganizerEvents(result.events));
    }
    if (user?.role === "PLACEMENT_ADMIN" || user?.role === "SUPER_ADMIN") {
      api<{ drives: any[] }>("/admin/placement/drives").then((result) => setPlacementDrives(result.drives));
    }
  }

  useEffect(() => {
    load();
  }, [user?.role]);

  async function createEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await api("/admin/organizer/events", {
      method: "POST",
      body: JSON.stringify({
        title: form.get("title"),
        category: form.get("category"),
        club: form.get("club"),
        description: form.get("description"),
        venue: form.get("venue"),
        startsAt: form.get("startsAt"),
        endsAt: form.get("endsAt"),
        seats: Number(form.get("seats")),
        branchEligibility: String(form.get("branchEligibility")).split(",").map((item) => item.trim()).filter(Boolean),
        tags: String(form.get("tags")).split(",").map((item) => item.trim()).filter(Boolean)
      })
    });
    setMessage("Event created successfully.");
    event.currentTarget.reset();
    load();
  }

  async function createDrive(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await api("/companies", {
      method: "POST",
      body: JSON.stringify({
        name: form.get("name"),
        role: form.get("role"),
        packageLpa: Number(form.get("packageLpa")),
        location: form.get("location"),
        deadline: form.get("deadline"),
        description: form.get("description"),
        processStages: String(form.get("processStages")).split(",").map((item) => item.trim()).filter(Boolean),
        eligibleBranches: String(form.get("eligibleBranches")).split(",").map((item) => item.trim()).filter(Boolean),
        minCgpa: Number(form.get("minCgpa")),
        maxBacklogs: Number(form.get("maxBacklogs")),
        requiredSkills: String(form.get("requiredSkills")).split(",").map((item) => item.trim()).filter(Boolean)
      })
    });
    setMessage("Placement drive created successfully.");
    event.currentTarget.reset();
    load();
  }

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
      {message && <div className="success-box">{message}</div>}

      <section className="dashboard-grid">
        {analytics.roleDashboard.type === "ORGANIZER" && (
          <>
            <article className="card span-2">
              <div className="section-title">
                <h2>Organizer event control</h2>
                <Badge tone="brand">Registrations + attendance</Badge>
              </div>
              <div className="item-list">
                {(organizerEvents.length ? organizerEvents : analytics.roleDashboard.myEvents).map((event) => (
                  <div className="list-item" key={event.id}>
                    <div>
                      <h3>{event.title}</h3>
                      <p>{event.registrations?.length ?? event.registrations}/{event.seats} seats filled · {event.category} · {new Date(event.startsAt).toLocaleDateString()}</p>
                    </div>
                    <button className="secondary-button" onClick={() => {
                      const registrations = event.registrations || [];
                      const csv = ["Name,Email,Branch,Status", ...registrations.map((item: any) => `${item.user.name},${item.user.email},${item.user.profile?.branch || ""},${item.status}`)].join("\n");
                      const blob = new Blob([csv], { type: "text/csv" });
                      const url = URL.createObjectURL(blob);
                      const link = document.createElement("a");
                      link.href = url;
                      link.download = `${event.title}-participants.csv`;
                      link.click();
                      URL.revokeObjectURL(url);
                    }}>Export</button>
                  </div>
                ))}
              </div>
              <p>{analytics.roleDashboard.nextAction}</p>
            </article>

            <form className="card profile-form" onSubmit={createEvent}>
              <h2>Create event</h2>
              <div className="form-grid">
                <input name="title" placeholder="Event title" required />
                <input name="category" placeholder="Category" required />
                <input name="club" placeholder="Club / organizer" required />
                <input name="venue" placeholder="Venue" required />
                <input name="startsAt" type="datetime-local" required />
                <input name="endsAt" type="datetime-local" required />
                <input name="seats" type="number" placeholder="Seats" required />
                <input name="branchEligibility" placeholder="Branches, comma separated" />
              </div>
              <textarea name="description" placeholder="Description" required />
              <input name="tags" placeholder="Tags, comma separated" />
              <button className="primary-button">Publish event</button>
            </form>
          </>
        )}

        {analytics.roleDashboard.type === "PLACEMENT_ADMIN" && (
          <>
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

            <form className="card profile-form" onSubmit={createDrive}>
              <h2>Add placement drive</h2>
              <div className="form-grid">
                <input name="name" placeholder="Company name" required />
                <input name="role" placeholder="Role" required />
                <input name="packageLpa" type="number" step="0.1" placeholder="Package LPA" required />
                <input name="location" placeholder="Location" required />
                <input name="deadline" type="datetime-local" required />
                <input name="minCgpa" type="number" step="0.1" placeholder="Min CGPA" required />
                <input name="maxBacklogs" type="number" placeholder="Max backlogs" required />
                <input name="eligibleBranches" placeholder="Eligible branches" required />
              </div>
              <textarea name="description" placeholder="Drive description" required />
              <input name="requiredSkills" placeholder="Required skills, comma separated" required />
              <input name="processStages" placeholder="Process stages, comma separated" required />
              <button className="primary-button">Publish drive</button>
            </form>

            <article className="card span-2">
              <h2>Applications by drive</h2>
              <div className="item-list">
                {placementDrives.map((drive) => (
                  <div className="list-item" key={drive.id}>
                    <div>
                      <h3>{drive.name}</h3>
                      <p>{drive.applications.length} applications · {drive.applications.map((app: any) => app.user.name).slice(0, 3).join(", ") || "No applicants yet"}</p>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </>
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
