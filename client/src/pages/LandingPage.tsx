import { ArrowRight, BriefcaseBusiness, CalendarCheck, FileSearch, Sparkles, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

const features: Array<[string, string, LucideIcon]> = [
  ["Smart Events", "Find workshops, hackathons, and career sessions that match your profile.", CalendarCheck],
  ["Placement Portal", "Check eligibility, deadlines, requirements, and application status.", BriefcaseBusiness],
  ["Resume Analyzer", "Upload a PDF and get practical, student-friendly resume feedback.", FileSearch],
  ["Explainable AI Picks", "See match scores with reasons, not black-box suggestions.", Sparkles]
];

export function LandingPage() {
  return (
    <main className="landing">
      <nav className="landing-nav">
        <div className="brand">
          <span className="brand-mark">CC</span>
          <span>
            <strong>CampusConnect AI</strong>
            <small>AI-Powered Campus & Career Growth Platform</small>
          </span>
        </div>
        <Link to="/login" className="primary-button">Launch app</Link>
      </nav>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">Campus decisions, career-ready outcomes</span>
          <h1>One AI-powered command center for events, placements, resumes, and skill growth.</h1>
          <p>
            CampusConnect AI helps students discover the right opportunities, check placement eligibility,
            improve resumes, close skill gaps, and act on personalized recommendations.
          </p>
          <div className="hero-actions">
            <Link to="/login" className="primary-button">Get started <ArrowRight size={18} /></Link>
            <a href="#platform" className="secondary-button">Explore platform</a>
          </div>
        </div>

        <div className="hero-panel">
          <div className="score-ring">92%</div>
          <h3>Profile readiness</h3>
          <p>Eligible for 4 drives and matched with 6 campus opportunities this week.</p>
          <div className="mini-list">
            <span>NovaTech Labs match: 94%</span>
            <span>AI Career Sprint match: 88%</span>
            <span>Resume score improved by 14 points</span>
          </div>
        </div>
      </section>

      <section id="platform" className="feature-grid">
        {features.map(([title, body, Icon]) => (
          <article className="feature-card" key={String(title)}>
            <Icon size={28} />
            <h3>{title}</h3>
            <p>{body}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
