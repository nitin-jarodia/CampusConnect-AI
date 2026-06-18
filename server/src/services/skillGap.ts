import { normalize } from "../lib/json.js";

const ROLE_SKILLS: Record<string, string[]> = {
  "Software Engineer": ["JavaScript", "TypeScript", "React", "Node.js", "SQL", "Git", "System Design"],
  "AI Engineer": ["Python", "Machine Learning", "Deep Learning", "Data Analysis", "Model Evaluation", "MLOps"],
  "Data Scientist": ["Python", "SQL", "Statistics", "Machine Learning", "Data Visualization", "Experimentation"],
  "Web Developer": ["HTML", "CSS", "JavaScript", "React", "APIs", "Git", "Testing"],
  "Frontend Developer": ["HTML", "CSS", "JavaScript", "TypeScript", "React", "Accessibility", "Testing"],
  "Backend Developer": ["Node.js", "Express", "SQL", "Databases", "APIs", "Docker", "System Design"],
  "Data Analyst": ["Python", "SQL", "Excel", "Data Analysis", "Statistics", "Dashboards"],
  "ML Engineer": ["Python", "Machine Learning", "Data Analysis", "Model Evaluation", "MLOps"],
  "Product Manager": ["Communication", "User Research", "Analytics", "Roadmapping", "Leadership"]
};

export function getRoleSkills(targetRole = "Software Engineer") {
  return ROLE_SKILLS[targetRole] ?? ROLE_SKILLS["Software Engineer"];
}

export function analyzeSkillGap(currentSkills: string[], targetRole = "Software Engineer", resumeSkills: string[] = []) {
  const required = getRoleSkills(targetRole);
  const combinedSkills = [...new Set([...currentSkills, ...resumeSkills])];
  const currentSet = new Set(combinedSkills.map(normalize));
  const missing = required.filter((skill) => !currentSet.has(normalize(skill)));
  const matched = required.filter((skill) => currentSet.has(normalize(skill)));
  const score = Math.round((matched.length / required.length) * 100);

  const roadmap = missing.slice(0, 5).map((skill, index) => ({
    step: index + 1,
    skill,
    why: `${skill} is commonly expected for ${targetRole} campus opportunities.`,
    action: `Build one small proof-of-work project or certification around ${skill}.`
  }));
  const weakAreas = [
    missing.some((skill) => /system|api|database|docker|mlops/i.test(skill)) ? "Project depth and implementation evidence" : "",
    missing.some((skill) => /communication|leadership|research|roadmap/i.test(skill)) ? "Product and communication evidence" : "",
    missing.length > required.length / 2 ? "Core role fundamentals" : ""
  ].filter(Boolean);

  return {
    targetRole,
    score,
    matched,
    missing,
    weakAreas,
    priority: missing.map((skill, index) => ({
      skill,
      priority: index < 2 ? "High" : index < 4 ? "Medium" : "Low",
      nextStep: `Spend 2 focused weeks on ${skill} and add proof to your profile/resume.`
    })),
    roadmap,
    explanation: missing.length
      ? `You are close on ${matched.length} of ${required.length} core ${targetRole} skills. Focus next on ${missing.slice(0, 3).join(", ")}.`
      : `Your listed skills cover the core ${targetRole} expectations. Keep adding project evidence.`
  };
}

export function generateCareerRoadmap(input: {
  targetRole: string;
  currentSkills: string[];
  resumeSkills?: string[];
  year?: number;
  resumeScore?: number;
}) {
  const gap = analyzeSkillGap(input.currentSkills, input.targetRole, input.resumeSkills ?? []);
  const startFocus = input.year && input.year <= 2 ? "foundation" : "placement proof";
  const months = [
    {
      month: "Month 1",
      focus: `Build ${startFocus} for ${input.targetRole}`,
      skills: gap.missing.slice(0, 2),
      project: `Create a small ${input.targetRole} proof-of-work project using ${gap.missing[0] || "your strongest skill"}.`,
      practice: "Revise fundamentals and update your CampusConnect profile.",
      milestone: "Profile and resume clearly show one role-aligned project."
    },
    {
      month: "Month 2",
      focus: "Strengthen practical skills",
      skills: gap.missing.slice(2, 4),
      project: "Improve the project with real data, users, APIs, dashboards, or deployment.",
      practice: "Solve role-specific interview or case questions twice a week.",
      milestone: "Resume score and skill coverage improve with measurable project outcomes."
    },
    {
      month: "Month 3",
      focus: "Placement readiness",
      skills: gap.missing.slice(4, 6),
      project: "Package your work into a portfolio-ready case study.",
      practice: "Mock interviews, aptitude practice, and company-specific preparation.",
      milestone: "Apply to matching drives with a clear story for projects and skills."
    }
  ];

  if ((input.resumeScore ?? 0) < 70) {
    months[0].practice += " Prioritize resume structure, missing sections, and stronger bullet points.";
  }

  return {
    targetRole: input.targetRole,
    readinessScore: gap.score,
    summary: gap.explanation,
    months,
    milestones: months.map((month) => month.milestone)
  };
}

export const targetRoles = Object.keys(ROLE_SKILLS);
