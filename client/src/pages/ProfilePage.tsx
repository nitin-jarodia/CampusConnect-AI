import { FormEvent, useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import { Badge, PageHeader, StatCard } from "../components/Ui";
import type { Profile } from "../types";

function split(value: string) {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

export function ProfilePage() {
  const { user, profile, refresh } = useAuth();
  const [current, setCurrent] = useState<Profile | null>(profile);
  const [studentName, setStudentName] = useState(user?.name || "");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api<{ profile: Profile; user: { name: string; email: string } }>("/profile").then((data) => {
      setCurrent(data.profile);
      setStudentName(data.user.name);
    });
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await api("/profile", {
      method: "PUT",
      body: JSON.stringify({
        branch: form.get("branch"),
        year: Number(form.get("year")),
        cgpa: Number(form.get("cgpa")),
        backlogs: Number(form.get("backlogs")),
        targetRole: form.get("targetRole"),
        name: form.get("name"),
        interests: split(String(form.get("interests"))),
        skills: split(String(form.get("skills"))),
        projects: split(String(form.get("projects"))),
        certifications: split(String(form.get("certifications")))
      })
    });
    setSaved(true);
    refresh();
  }

  if (!current) return <div className="page"><div className="card">Loading profile...</div></div>;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Student profile"
        title="Make your recommendations smarter"
        description="CampusConnect AI uses this profile for event matches, placement eligibility, resume context, and skill-gap analysis."
      />

      <section className="stats-grid">
        <StatCard label="Completion" value={`${current.completion}%`} hint="Higher completion improves matching" />
        <StatCard label="Target role" value={current.targetRole} hint="Used for resume and skills" />
        <StatCard label="Skills listed" value={current.skills.length} hint="Compared against drives" />
        <StatCard label="Resume" value={current.resumeUrl ? "Uploaded" : "Missing"} hint={current.resumeUrl || "Analyze a PDF resume"} />
      </section>

      {saved && <div className="success-box">Profile updated. Recommendations will reflect the latest data.</div>}

      <form className="card profile-form" onSubmit={submit}>
        <div className="form-grid">
          <label>Full name<input name="name" defaultValue={studentName} /></label>
          <label>Branch<input name="branch" defaultValue={current.branch} /></label>
          <label>Year<input name="year" type="number" min="1" max="5" defaultValue={current.year} /></label>
          <label>CGPA<input name="cgpa" type="number" step="0.1" min="0" max="10" defaultValue={current.cgpa} /></label>
          <label>Backlogs<input name="backlogs" type="number" min="0" defaultValue={current.backlogs} /></label>
          <label>Target role<input name="targetRole" defaultValue={current.targetRole} /></label>
        </div>
        <label>Interests<textarea name="interests" defaultValue={current.interests.join(", ")} /></label>
        <label>Skills<textarea name="skills" defaultValue={current.skills.join(", ")} /></label>
        <label>Projects<textarea name="projects" defaultValue={current.projects.join(", ")} /></label>
        <label>Certifications<textarea name="certifications" defaultValue={current.certifications.join(", ")} /></label>
        <button className="primary-button">Save profile</button>
      </form>

      <div className="tag-row">{current.skills.map((skill) => <Badge key={skill}>{skill}</Badge>)}</div>
    </div>
  );
}
