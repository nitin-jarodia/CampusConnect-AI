import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Badge, EmptyState, PageHeader } from "../components/Ui";
import type { Recommendation } from "../types";

export function RecommendationsPage() {
  const [items, setItems] = useState<Recommendation[]>([]);
  const [skillGap, setSkillGap] = useState<any>(null);

  useEffect(() => {
    api<{ items: Recommendation[] }>("/recommendations").then((data) => setItems(data.items));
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
