import { normalize } from "../lib/json.js";

const ROLE_SKILLS: Record<string, string[]> = {
  "Software Engineer": ["JavaScript", "TypeScript", "React", "Node.js", "SQL", "Git", "System Design"],
  "Frontend Developer": ["HTML", "CSS", "JavaScript", "TypeScript", "React", "Accessibility", "Testing"],
  "Backend Developer": ["Node.js", "Express", "SQL", "Databases", "APIs", "Docker", "System Design"],
  "Data Analyst": ["Python", "SQL", "Excel", "Data Analysis", "Statistics", "Dashboards"],
  "ML Engineer": ["Python", "Machine Learning", "Data Analysis", "Model Evaluation", "MLOps"],
  "Product Manager": ["Communication", "User Research", "Analytics", "Roadmapping", "Leadership"]
};

export function getRoleSkills(targetRole = "Software Engineer") {
  return ROLE_SKILLS[targetRole] ?? ROLE_SKILLS["Software Engineer"];
}

export function analyzeSkillGap(currentSkills: string[], targetRole = "Software Engineer") {
  const required = getRoleSkills(targetRole);
  const currentSet = new Set(currentSkills.map(normalize));
  const missing = required.filter((skill) => !currentSet.has(normalize(skill)));
  const matched = required.filter((skill) => currentSet.has(normalize(skill)));
  const score = Math.round((matched.length / required.length) * 100);

  const roadmap = missing.slice(0, 5).map((skill, index) => ({
    step: index + 1,
    skill,
    why: `${skill} is commonly expected for ${targetRole} campus opportunities.`,
    action: `Build one small proof-of-work project or certification around ${skill}.`
  }));

  return {
    targetRole,
    score,
    matched,
    missing,
    roadmap,
    explanation: missing.length
      ? `You are close on ${matched.length} of ${required.length} core ${targetRole} skills. Focus next on ${missing.slice(0, 3).join(", ")}.`
      : `Your listed skills cover the core ${targetRole} expectations. Keep adding project evidence.`
  };
}

export const targetRoles = Object.keys(ROLE_SKILLS);
