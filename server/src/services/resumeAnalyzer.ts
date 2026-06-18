import { parseList } from "../lib/json.js";

const KNOWN_SKILLS = [
  "JavaScript",
  "TypeScript",
  "React",
  "Node.js",
  "Express",
  "Python",
  "Java",
  "SQL",
  "MongoDB",
  "Prisma",
  "Machine Learning",
  "Data Analysis",
  "AWS",
  "Docker",
  "Git",
  "Communication",
  "Leadership"
];

const SECTION_RULES = [
  { label: "Education", pattern: /education|degree|university|college/i },
  { label: "Projects", pattern: /project|github|built|developed/i },
  { label: "Experience", pattern: /experience|intern|work|responsibilit/i },
  { label: "Skills", pattern: /skills|technologies|tools/i },
  { label: "Certifications", pattern: /certification|certificate|course/i }
];

const ROLE_KEYWORDS: Record<string, string[]> = {
  "Software Engineer": ["JavaScript", "React", "Node.js", "SQL", "Git"],
  "Data Analyst": ["Python", "SQL", "Data Analysis", "Machine Learning"],
  "Product Manager": ["Communication", "Leadership", "Data Analysis"],
  "Frontend Developer": ["JavaScript", "TypeScript", "React", "Git"],
  "Backend Developer": ["Node.js", "Express", "SQL", "Docker"]
};

export function analyzeResumeText(text: string, targetRole = "Software Engineer", profileSkills: string[] = []) {
  const normalizedText = text.toLowerCase();
  const extractedSkills = KNOWN_SKILLS.filter((skill) => normalizedText.includes(skill.toLowerCase()));
  const missingSections = SECTION_RULES.filter((rule) => !rule.pattern.test(text)).map((rule) => rule.label);
  const targetKeywords = ROLE_KEYWORDS[targetRole] ?? ROLE_KEYWORDS["Software Engineer"];
  const allSkills = new Set([...profileSkills, ...extractedSkills].map((skill) => skill.toLowerCase()));
  const missingKeywords = targetKeywords.filter((skill) => !allSkills.has(skill.toLowerCase()));

  const sectionScore = Math.round(((SECTION_RULES.length - missingSections.length) / SECTION_RULES.length) * 45);
  const skillScore = Math.min(35, extractedSkills.length * 5);
  const lengthScore = text.length > 1200 ? 20 : text.length > 600 ? 14 : 8;
  const score = Math.min(100, sectionScore + skillScore + lengthScore);

  const strengths = [
    extractedSkills.length ? `Shows relevant skills such as ${extractedSkills.slice(0, 4).join(", ")}.` : "Has a resume foundation ready for skill enrichment.",
    missingSections.length < 2 ? "Covers most expected campus placement resume sections." : "Can become stronger with clearer section coverage."
  ];

  const improvements = [
    ...missingSections.map((section) => `Add a clear ${section} section with measurable details.`),
    ...missingKeywords.map((skill) => `Add evidence for ${skill} if it is part of your target role.`),
    "Use action verbs and metrics for projects, internships, and leadership work."
  ].slice(0, 6);

  return {
    score,
    extractedSkills,
    missingSections,
    strengths,
    improvements,
    targetRole
  };
}

export function analyzeResumeFallback(fileName: string, targetRole: string, profileSkillsJson?: string) {
  const profileSkills = parseList(profileSkillsJson);
  return analyzeResumeText(`${fileName} ${profileSkills.join(" ")}`, targetRole, profileSkills);
}
