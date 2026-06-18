import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Badge, EmptyState, PageHeader } from "../components/Ui";
import type { Company, Recommendation } from "../types";

export function PlacementsPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [search, setSearch] = useState("");
  const [skill, setSkill] = useState("");
  const [sort, setSort] = useState("deadline");
  const [eligibleOnly, setEligibleOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (skill) params.set("skill", skill);
    if (eligibleOnly) params.set("eligible", "true");
    params.set("sort", sort);
    api<{ items: Company[] }>(`/companies?${params}`)
      .then((data) => setCompanies(data.items))
      .finally(() => setLoading(false));
  }, [search, skill, sort, eligibleOnly]);

  useEffect(() => {
    api<{ companyRecommendations: Recommendation[] }>("/recommendations").then((data) => setRecommendations(data.companyRecommendations.slice(0, 3)));
  }, []);

  return (
    <div className="page">
      <PageHeader
        eyebrow="Placement portal"
        title="Track drives and eligibility"
        description="See company requirements, deadlines, process stages, package, and whether your profile is eligible right now."
      />

      <div className="filters">
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search companies or roles..." />
        <input value={skill} onChange={(event) => setSkill(event.target.value)} placeholder="Filter by skill, e.g. React" />
        <select value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="deadline">Deadline first</option>
          <option value="match">Best match</option>
          <option value="package">Highest package</option>
        </select>
        <label className="checkbox-filter">
          <input type="checkbox" checked={eligibleOnly} onChange={(event) => setEligibleOnly(event.target.checked)} />
          Eligible only
        </label>
      </div>

      <section className="recommendation-strip">
        {recommendations.map((item) => (
          <Link to={`/placements/${item.targetId}`} className="mini-recommendation" key={item.targetId}>
            <Badge tone={item.eligibilityStatus === "Eligible" ? "success" : "warn"}>{item.score}% match</Badge>
            <strong>{item.title}</strong>
            <small>{item.nextAction}</small>
          </Link>
        ))}
      </section>

      {loading && <div className="card">Loading placement drives...</div>}
      <section className="cards-grid">
        {companies.map((company) => (
          <Link className="opportunity-card" to={`/placements/${company.id}`} key={company.id}>
            <div className="card-topline">
              <Badge tone={company.eligibility?.eligible ? "success" : "warn"}>
                {company.match?.level || (company.eligibility?.eligible ? "Eligible" : "Improve match")}
              </Badge>
              <span>{company.match?.score ?? 0}% match · {company.packageLpa} LPA</span>
            </div>
            <h2>{company.name}</h2>
            <p>{company.role} · {company.location}</p>
            <div className="meta-row">
              <span>Deadline {new Date(company.deadline).toLocaleDateString()}</span>
              <span>CGPA {company.minCgpa}+</span>
            </div>
            <div className="tag-row">
              {company.requiredSkills.slice(0, 4).map((skill) => <Badge key={skill}>{skill}</Badge>)}
            </div>
            {company.match?.nextActions?.[0] && <p className="card-note">{company.match.nextActions[0]}</p>}
          </Link>
        ))}
      </section>
      {!companies.length && <EmptyState title="No drives found" body="Try searching another role or wait for placement updates." />}
    </div>
  );
}
