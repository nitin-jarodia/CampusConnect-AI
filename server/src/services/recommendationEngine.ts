import type { Company, Event, Profile } from "@prisma/client";
import { normalize, overlapScore, parseList } from "../lib/json.js";

export function scoreEvent(profile: Profile, event: Event) {
  const interests = parseList(profile.interests);
  const skills = parseList(profile.skills);
  const tags = parseList(event.tags);
  const branches = parseList(event.branchEligibility);
  const interestScore = overlapScore(interests, tags);
  const skillScore = overlapScore(skills, tags);
  const branchScore = branches.length === 0 || branches.includes(profile.branch) ? 25 : 0;
  const yearScore = (!event.minYear || profile.year >= event.minYear) && (!event.maxYear || profile.year <= event.maxYear) ? 15 : 0;
  const score = Math.min(100, Math.round(interestScore * 0.35 + skillScore * 0.25 + branchScore + yearScore));

  const matched = tags.filter((tag) =>
    [...interests, ...skills].map(normalize).includes(normalize(tag))
  );

  return {
    score,
    reason: matched.length
      ? `Matches your ${matched.slice(0, 3).join(", ")} profile signals and fits your branch/year.`
      : `Fits your ${profile.branch} profile and can broaden your campus growth plan.`
  };
}

export function scoreCompany(profile: Profile, company: Company) {
  const requiredSkills = parseList(company.requiredSkills);
  const eligibleBranches = parseList(company.eligibleBranches);
  const skills = parseList(profile.skills);
  const skillScore = overlapScore(skills, requiredSkills);
  const branchScore = eligibleBranches.includes(profile.branch) ? 25 : 0;
  const cgpaScore = profile.cgpa >= company.minCgpa ? 20 : Math.max(0, Math.round((profile.cgpa / company.minCgpa) * 20));
  const backlogScore = profile.backlogs <= company.maxBacklogs ? 15 : 0;
  const score = Math.min(100, Math.round(skillScore * 0.4 + branchScore + cgpaScore + backlogScore));
  const missing = requiredSkills.filter((skill) => !skills.map(normalize).includes(normalize(skill)));

  return {
    score,
    reason: missing.length
      ? `You meet key eligibility signals, but ${missing.slice(0, 3).join(", ")} would improve your match.`
      : `Strong match: your branch, CGPA, backlog status, and core skills align with this drive.`
  };
}
