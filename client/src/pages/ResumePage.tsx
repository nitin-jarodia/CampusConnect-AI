import { FormEvent, useEffect, useState } from "react";
import { api } from "../api";
import { Badge, EmptyState, PageHeader } from "../components/Ui";
import type { ResumeReport } from "../types";

export function ResumePage() {
  const [reports, setReports] = useState<ResumeReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    const data = await api<{ reports: ResumeReport[] }>("/resume");
    setReports(data.reports);
  }

  useEffect(() => {
    load();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await api("/resume/analyze", { method: "POST", body: form });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to analyze this resume.");
    } finally {
      setLoading(false);
    }
  }

  const latest = reports[0];

  return (
    <div className="page">
      <PageHeader
        eyebrow="Resume analyzer"
        title="Turn your resume into a placement-ready asset"
        description="Upload a PDF to extract skills, score section coverage, and get practical suggestions for your target role."
      />

      <form className="card upload-card" onSubmit={submit}>
        <input name="resume" type="file" accept="application/pdf" required />
        <input name="targetRole" placeholder="Target role, e.g. Software Engineer" />
        <button className="primary-button" disabled={loading}>{loading ? "Analyzing..." : "Analyze resume"}</button>
      </form>
      {error && <div className="error-box">{error}</div>}

      {latest ? (
        <section className="detail-grid">
          <article className="card">
            <h2>Latest score</h2>
            <div className="score-ring">{latest.score}</div>
            <p>{latest.fileName}</p>
          </article>
          <article className="card span-2">
            <h2>Improvement checklist</h2>
            <div className="item-list">
              {latest.improvements.map((item) => <div className="list-item" key={item}>{item}</div>)}
            </div>
          </article>
          <article className="card">
            <h2>Extracted skills</h2>
            <div className="tag-row">{latest.extractedSkills.map((skill) => <Badge key={skill}>{skill}</Badge>)}</div>
          </article>
          <article className="card">
            <h2>Missing sections</h2>
            <div className="tag-row">{latest.missingSections.map((section) => <Badge tone="warn" key={section}>{section}</Badge>)}</div>
          </article>
          <article className="card span-2">
            <h2>Strengths</h2>
            <div className="timeline">{latest.strengths.map((item) => <span key={item}>{item}</span>)}</div>
          </article>
        </section>
      ) : (
        <EmptyState title="No resume reports yet" body="Upload your first resume PDF to generate a score and improvement plan." />
      )}
    </div>
  );
}
