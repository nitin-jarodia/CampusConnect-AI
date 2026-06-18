import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api";
import { Badge, PageHeader } from "../components/Ui";
import type { Company } from "../types";

export function CompanyDetailPage() {
  const { id } = useParams();
  const [company, setCompany] = useState<Company | null>(null);
  const [message, setMessage] = useState("");

  async function load() {
    const data = await api<{ company: Company }>(`/companies/${id}`);
    setCompany(data.company);
  }

  useEffect(() => {
    load();
  }, [id]);

  async function apply() {
    await api(`/companies/${id}/apply`, { method: "POST" });
    setMessage("Application submitted to the placement cell.");
    load();
  }

  if (!company) return <div className="page"><div className="card">Loading company...</div></div>;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Company drive"
        title={`${company.name} · ${company.role}`}
        description={company.description}
        actions={
          <button className="primary-button" onClick={apply} disabled={!company.eligibility?.eligible || company.applied}>
            {company.applied ? "Applied" : company.eligibility?.eligible ? "Apply now" : "Not eligible yet"}
          </button>
        }
      />

      {message && <div className="success-box">{message}</div>}

      <section className="detail-grid">
        <article className="card">
          <h2>Drive snapshot</h2>
          <div className="facts">
            <span><strong>Package</strong>{company.packageLpa} LPA</span>
            <span><strong>Location</strong>{company.location}</span>
            <span><strong>Deadline</strong>{new Date(company.deadline).toLocaleDateString()}</span>
            <span><strong>CGPA</strong>{company.minCgpa}+</span>
            <span><strong>Backlogs</strong>Max {company.maxBacklogs}</span>
          </div>
        </article>

        <article className="card span-2">
          <h2>Eligibility reasoning</h2>
          <div className="item-list">
            {company.eligibility?.reasons.map((reason) => (
              <div className="list-item" key={reason}>
                <Badge tone={reason.includes("Needs") || reason.includes("Add") || reason.includes("Open to") ? "warn" : "success"}>
                  {reason.includes("Needs") || reason.includes("Add") || reason.includes("Open to") ? "Action" : "Met"}
                </Badge>
                <strong>{reason}</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="card">
          <h2>Selection process</h2>
          <div className="timeline">
            {company.processStages.map((stage, index) => <span key={stage}>{index + 1}. {stage}</span>)}
          </div>
        </article>

        <article className="card span-2">
          <h2>Required skills</h2>
          <div className="tag-row">{company.requiredSkills.map((skill) => <Badge key={skill}>{skill}</Badge>)}</div>
        </article>
      </section>
    </div>
  );
}
