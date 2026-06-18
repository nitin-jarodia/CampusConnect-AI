import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Badge, EmptyState, PageHeader } from "../components/Ui";
import type { ReadinessScore, Recommendation, SkillGapResult, WeeklyAction } from "../types";

export function RecommendationsPage() {
  const [items, setItems] = useState<Recommendation[]>([]);
  const [eventRecommendations, setEventRecommendations] = useState<Recommendation[]>([]);
  const [companyRecommendations, setCompanyRecommendations] = useState<Recommendation[]>([]);
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyAction[]>([]);
  const [readiness, setReadiness] = useState<ReadinessScore | null>(null);
  const [skillGap, setSkillGap] = useState<SkillGapResult | null>(null);
  const [targetRole, setTargetRole] = useState("Software Engineer");

  async function load(role = targetRole) {
    api<{
      items: Recommendation[];
      eventRecommendations: Recommendation[];
      companyRecommendations: Recommendation[];
      weeklyPlan: WeeklyAction[];
      readiness: ReadinessScore;
    }>("/recommendations").then((data) => {
      setItems(data.items);
      setEventRecommendations(data.eventRecommendations);
      setCompanyRecommendations(data.companyRecommendations);
      setWeeklyPlan(data.weeklyPlan);
      setReadiness(data.readiness);
    });
    api<SkillGapResult>(`/skill-gap?role=${encodeURIComponent(role)}`).then((data) => {
      setSkillGap(data);
      setTargetRole(data.targetRole);
    });
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="page">
      <PageHeader
        eyebrow="Explainable AI"
        title="Recommended next moves"
        description="Explainable event matches, company matches, role readiness, and a practical roadmap based on your profile and resume."
        actions={
          <select value={targetRole} onChange={(event) => load(event.target.value)}>
            {(skillGap?.targetRoles || ["Software Engineer", "AI Engineer", "Data Scientist", "Product Manager", "Web Developer", "Backend Developer"]).map((role) => (
              <option key={role}>{role}</option>
            ))}
          </select>
        }
      />

      <section className="dashboard-grid">
        <article className="card span-2">
          <div className="section-title">
            <h2>Personalized weekly action plan</h2>
            {readiness && <Badge tone={readiness.score >= 70 ? "success" : "warn"}>{readiness.score}% ready</Badge>}
          </div>
          <div className="item-list">
            {weeklyPlan.map((action) => (
              <Link className="list-item action-item" key={`${action.type}-${action.title}`} to={action.actionUrl || "/dashboard"}>
                <Badge tone={action.priority === "High" ? "warn" : "brand"}>{action.priority}</Badge>
                <div>
                  <h3>{action.title}</h3>
                  <p>{action.reason}</p>
                </div>
              </Link>
            ))}
          </div>
        </article>

        <article className="card">
          <h2>Next best action</h2>
          <p>{readiness?.nextBestAction}</p>
          <div className="timeline">
            {readiness?.risks.map((risk) => <span key={risk}>{risk}</span>)}
          </div>
        </article>

        <article className="card span-2">
          <h2>Event recommendations</h2>
          <div className="item-list">
            {eventRecommendations.map((item) => (
              <Link className="list-item" key={`${item.type}-${item.targetId}`} to={`/events/${item.targetId}`}>
                <Badge tone="brand">{item.score}%</Badge>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.reason}</p>
                  {item.matchedSignals?.length ? <small>Because you liked {item.matchedSignals.join(", ")}</small> : null}
                </div>
              </Link>
            ))}
            {!eventRecommendations.length && <EmptyState title="No event recommendations" body="Add interests, skills, or bookmarks to improve event matching." />}
          </div>
        </article>

        <article className="card">
          <h2>Company recommendations</h2>
          <div className="compact-list">
            {companyRecommendations.map((item) => (
              <Link to={`/placements/${item.targetId}`} key={`${item.type}-${item.targetId}`}>
                <strong>{item.title}</strong>
                <small>{item.score}% · {item.eligibilityStatus} · {item.nextAction}</small>
              </Link>
            ))}
          </div>
        </article>

        <article className="card">
          <h2>Skill gap for {skillGap?.targetRole}</h2>
          <div className="score-ring small">{skillGap?.score ?? 0}%</div>
          <p>{skillGap?.explanation}</p>
          <div className="tag-row">
            {skillGap?.missing?.slice(0, 6).map((skill: string) => <Badge tone="warn" key={skill}>{skill}</Badge>)}
          </div>
        </article>

        <article className="card span-2">
          <h2>Career roadmap</h2>
          <div className="roadmap-grid">
            {skillGap?.roadmapPlan.months.map((month) => (
              <div className="roadmap-card" key={month.month}>
                <Badge tone="brand">{month.month}</Badge>
                <h3>{month.focus}</h3>
                <p>{month.project}</p>
                <small>{month.practice}</small>
                <strong>{month.milestone}</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="card">
          <h2>Priority learning order</h2>
          <div className="timeline">
            {skillGap?.priority.map((item) => (
              <span key={item.skill}><strong>{item.priority}: {item.skill}</strong>{item.nextStep}</span>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
