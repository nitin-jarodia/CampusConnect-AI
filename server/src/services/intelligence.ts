import type { Company, Event, Profile, ResumeReport } from "@prisma/client";
import { normalize, parseList } from "../lib/json.js";
import { getRoleSkills, analyzeSkillGap } from "./skillGap.js";
import { scoreCompany, scoreEvent } from "./recommendationEngine.js";

export type PlacementMatch = {
  score: number;
  eligible: boolean;
  level: "Excellent" | "Strong" | "Developing" | "Blocked";
  blockers: string[];
  strengths: string[];
  nextActions: string[];
  breakdown: {
    branch: number;
    cgpa: number;
    backlogs: number;
    skills: number;
  };
};

function hasSkill(skills: string[], target: string) {
  return skills.some((skill) => normalize(skill) === normalize(target));
}

export function buildPlacementMatch(company: Company, profile?: Profile | null): PlacementMatch | null {
  if (!profile) return null;

  const eligibleBranches = parseList(company.eligibleBranches);
  const requiredSkills = parseList(company.requiredSkills);
  const profileSkills = parseList(profile.skills);
  const branchOk = eligibleBranches.length === 0 || eligibleBranches.includes(profile.branch);
  const cgpaOk = profile.cgpa >= company.minCgpa;
  const backlogOk = profile.backlogs <= company.maxBacklogs;
  const matchedSkills = requiredSkills.filter((skill) => hasSkill(profileSkills, skill));
  const missingSkills = requiredSkills.filter((skill) => !hasSkill(profileSkills, skill));
  const skillScore = requiredSkills.length ? Math.round((matchedSkills.length / requiredSkills.length) * 100) : 100;

  const breakdown = {
    branch: branchOk ? 20 : 0,
    cgpa: cgpaOk ? 20 : Math.max(0, Math.round((profile.cgpa / company.minCgpa) * 20)),
    backlogs: backlogOk ? 15 : 0,
    skills: Math.round(skillScore * 0.45)
  };
  const score = Math.min(100, breakdown.branch + breakdown.cgpa + breakdown.backlogs + breakdown.skills);
  const blockers = [
    !branchOk ? `Branch not eligible. This drive is open to ${eligibleBranches.join(", ")}.` : "",
    !cgpaOk ? `CGPA needs to improve from ${profile.cgpa} to ${company.minCgpa}+.` : "",
    !backlogOk ? `Backlogs must be ${company.maxBacklogs} or fewer.` : ""
  ].filter(Boolean);
  const eligible = blockers.length === 0;

  const strengths = [
    branchOk ? "Branch criteria met" : "",
    cgpaOk ? "CGPA criteria met" : "",
    backlogOk ? "Backlog criteria met" : "",
    matchedSkills.length ? `Matched skills: ${matchedSkills.slice(0, 4).join(", ")}` : ""
  ].filter(Boolean);

  const nextActions = [
    ...blockers,
    ...missingSkills.slice(0, 4).map((skill) => `Build evidence for ${skill} before applying.`),
    missingSkills.length ? "Add one project or certification that proves the missing skills." : "Prepare company-specific projects and interview stories."
  ].slice(0, 6);

  return {
    score,
    eligible,
    level: !eligible ? "Blocked" : score >= 85 ? "Excellent" : score >= 70 ? "Strong" : "Developing",
    blockers,
    strengths,
    nextActions,
    breakdown
  };
}

export function buildReadinessScore(input: {
  profile?: Profile | null;
  latestResume?: ResumeReport | null;
  companies: Company[];
  registeredEventsCount: number;
}) {
  const { profile, latestResume, companies, registeredEventsCount } = input;
  if (!profile) {
    return {
      score: 20,
      level: "Profile needed",
      breakdown: { profile: 0, resume: 0, skills: 0, placements: 0, engagement: 20 },
      strengths: ["Account created"],
      risks: ["Complete your profile to unlock accurate guidance."],
      nextBestAction: "Complete your student profile."
    };
  }

  const profileScore = Math.min(100, profile.completion);
  const resumeScore = latestResume?.score ?? 0;
  const skillGap = analyzeSkillGap(parseList(profile.skills), profile.targetRole);
  const matches = companies.map((company) => buildPlacementMatch(company, profile)).filter(Boolean) as PlacementMatch[];
  const eligibleCount = matches.filter((match) => match.eligible).length;
  const placementScore = companies.length ? Math.round((eligibleCount / companies.length) * 100) : 35;
  const engagementScore = Math.min(100, registeredEventsCount * 25 + 25);
  const score = Math.round(profileScore * 0.25 + resumeScore * 0.25 + skillGap.score * 0.2 + placementScore * 0.2 + engagementScore * 0.1);

  const risks = [
    resumeScore < 70 ? "Resume needs stronger placement-ready evidence." : "",
    skillGap.missing.length ? `Missing ${skillGap.missing.slice(0, 3).join(", ")} for ${profile.targetRole}.` : "",
    eligibleCount === 0 ? "No open drives are fully eligible yet." : "",
    registeredEventsCount === 0 ? "No upcoming registered growth events." : ""
  ].filter(Boolean);

  return {
    score,
    level: score >= 85 ? "Placement ready" : score >= 70 ? "Nearly ready" : score >= 50 ? "Needs focused work" : "At risk",
    breakdown: {
      profile: profileScore,
      resume: resumeScore,
      skills: skillGap.score,
      placements: placementScore,
      engagement: engagementScore
    },
    strengths: [
      profile.completion >= 80 ? "Profile is detailed enough for good matching." : "",
      resumeScore >= 75 ? "Resume is in a strong range." : "",
      eligibleCount ? `Eligible for ${eligibleCount} active drive${eligibleCount > 1 ? "s" : ""}.` : "",
      skillGap.matched.length ? `Role skills covered: ${skillGap.matched.slice(0, 4).join(", ")}.` : ""
    ].filter(Boolean),
    risks,
    nextBestAction: risks[0] || "Apply to a matching company and keep preparing interview stories."
  };
}

export function buildWeeklyActionPlan(input: {
  profile?: Profile | null;
  latestResume?: ResumeReport | null;
  companies: Company[];
  events: Event[];
}) {
  const { profile, latestResume, companies, events } = input;
  if (!profile) {
    return [{ type: "PROFILE", title: "Complete your profile", priority: "High", reason: "Recommendations and eligibility checks need branch, CGPA, skills, and target role." }];
  }

  const companyMatches = companies
    .map((company) => ({ company, match: buildPlacementMatch(company, profile)! }))
    .sort((a, b) => b.match.score - a.match.score);
  const eventMatches = events
    .map((event) => ({ event, ...scoreEvent(profile, event) }))
    .sort((a, b) => b.score - a.score);
  const skillGap = analyzeSkillGap(parseList(profile.skills), profile.targetRole);

  return [
    companyMatches[0]
      ? {
          type: "PLACEMENT",
          title: companyMatches[0].match.eligible ? `Apply to ${companyMatches[0].company.name}` : `Improve match for ${companyMatches[0].company.name}`,
          priority: companyMatches[0].match.eligible ? "High" : "Medium",
          reason: `${companyMatches[0].match.score}% placement match for ${companyMatches[0].company.role}.`,
          actionUrl: `/placements/${companyMatches[0].company.id}`
        }
      : null,
    eventMatches[0]
      ? {
          type: "EVENT",
          title: `Attend ${eventMatches[0].event.title}`,
          priority: "Medium",
          reason: `${eventMatches[0].score}% event match: ${eventMatches[0].reason}`,
          actionUrl: `/events/${eventMatches[0].event.id}`
        }
      : null,
    !latestResume || latestResume.score < 75
      ? {
          type: "RESUME",
          title: "Upgrade your resume",
          priority: "High",
          reason: latestResume ? `Resume score is ${latestResume.score}. Fix the top improvement item.` : "Upload a resume to get targeted placement feedback.",
          actionUrl: "/resume"
        }
      : null,
    skillGap.missing[0]
      ? {
          type: "SKILL",
          title: `Learn ${skillGap.missing[0]}`,
          priority: "Medium",
          reason: `${skillGap.missing[0]} is a core gap for ${profile.targetRole}.`,
          actionUrl: "/recommendations"
        }
      : null
  ].filter(Boolean);
}

export function buildSmartAlerts(input: {
  profile?: Profile | null;
  latestResume?: ResumeReport | null;
  companies: Company[];
  events: Event[];
}) {
  const { profile, latestResume, companies, events } = input;
  const alerts = [];
  const soon = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  if (profile) {
    const urgentCompanies = companies
      .map((company) => ({ company, match: buildPlacementMatch(company, profile) }))
      .filter((item) => item.match?.eligible && item.company.deadline <= soon)
      .slice(0, 3);

    alerts.push(
      ...urgentCompanies.map((item) => ({
        type: "PLACEMENT",
        title: `${item.company.name} deadline approaching`,
        message: `You are eligible with a ${item.match!.score}% match. Apply before ${item.company.deadline.toLocaleDateString()}.`,
        priority: "High",
        actionUrl: `/placements/${item.company.id}`
      }))
    );
  }

  if (!latestResume || latestResume.score < 70) {
    alerts.push({
      type: "RESUME",
      title: "Resume needs attention",
      message: latestResume ? `Your resume score is ${latestResume.score}. Improve it before upcoming drives.` : "Upload your resume to unlock placement-ready feedback.",
      priority: "High",
      actionUrl: "/resume"
    });
  }

  alerts.push(
    ...events
      .filter((event) => event.startsAt <= soon)
      .slice(0, 2)
      .map((event) => ({
        type: "EVENT",
        title: `${event.title} is this week`,
        message: "This event can support your campus and career readiness plan.",
        priority: "Medium",
        actionUrl: `/events/${event.id}`
      }))
  );

  return alerts.slice(0, 6);
}
