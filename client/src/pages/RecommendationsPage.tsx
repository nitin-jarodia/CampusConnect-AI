import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Badge, EmptyState, PageHeader } from "../components/Ui";
import type { ReadinessScore, Recommendation, WeeklyAction } from "../types";

export function RecommendationsPage() {
  const [items, setItems] = useState<Recommendation[]>([]);
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyAction[]>([]);
  const [readiness, setReadiness] = useState<ReadinessScore | null>(null);
  const [skillGap, setSkillGap] = useState<any>(null);

  useEffect(() => {
    api<{ items: Recommendation[]; weeklyPlan: WeeklyAction[]; readiness: ReadinessScore }>("/recommendations").then((data) => {
      setItems(data.items);
      setWeeklyPlan(data.weeklyPlan);
      setReadiness(data.readiness);
    });
    api("/skill-gap").then(setSkillGap);
  }, []);

  return (
    <div className="page">
      <PageHeader
        eyebrow="Explainable AI"
        title="Recommended next moves"
        description="Every match score is based on your profile, interests, skills, branch, CGPA, and placement criteria."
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
          <h2>Opportunity matches</h2>
          <div className="item-list">
            {items.map((item) => (
              <Link className="list-item" key={`${item.type}-${item.targetId}`} to={item.type === "EVENT" ? `/events/${item.targetId}` : `/placements/${item.targetId}`}>
                <Badge tone="brand">{item.score}%</Badge>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.reason}</p>
                </div>
              </Link>
            ))}
            {!items.length && <EmptyState title="No recommendations" body="Add more interests and skills to your profile." />}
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
          <h2>Learning roadmap</h2>
          <div className="timeline">
            {skillGap?.roadmap?.map((step: any) => (
              <span key={step.skill}><strong>{step.step}. {step.skill}</strong>{step.action}</span>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
