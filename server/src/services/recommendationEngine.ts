import type { Company, Event, EventBookmark, EventRegistration, Profile, ResumeReport } from "@prisma/client";
import { normalize, overlapScore, parseList } from "../lib/json.js";

type EventActivity = {
  registrations?: Array<EventRegistration & { event?: Event }>;
  bookmarks?: Array<EventBookmark & { event?: Event }>;
};

export function scoreEvent(profile: Profile, event: Event, activity: EventActivity = {}) {
  const interests = parseList(profile.interests);
  const skills = parseList(profile.skills);
  const tags = parseList(event.tags);
  const branches = parseList(event.branchEligibility);
  const registeredSignals = activity.registrations?.flatMap((item) => parseList(item.event?.tags)) ?? [];
  const bookmarkedSignals = activity.bookmarks?.flatMap((item) => parseList(item.event?.tags)) ?? [];
  const activitySignals = [...registeredSignals, ...bookmarkedSignals];
  const interestScore = overlapScore(interests, tags);
  const skillScore = overlapScore(skills, tags);
  const activityScore = overlapScore(activitySignals, tags);
  const branchScore = branches.length === 0 || branches.includes(profile.branch) ? 25 : 0;
  const yearScore = (!event.minYear || profile.year >= event.minYear) && (!event.maxYear || profile.year <= event.maxYear) ? 15 : 0;
  const score = Math.min(100, Math.round(interestScore * 0.3 + skillScore * 0.2 + activityScore * 0.15 + branchScore + yearScore));

  const matched = tags.filter((tag) =>
    [...interests, ...skills, ...activitySignals].map(normalize).includes(normalize(tag))
  );

  return {
    score,
    matchedSignals: matched.slice(0, 5),
    strengths: [
      matched.length ? `Matches ${matched.slice(0, 3).join(", ")} from your interests, skills, or activity.` : "",
      branchScore ? `Relevant for ${profile.branch} students.` : "",
      yearScore ? `Fits your current year.` : ""
    ].filter(Boolean),
    nextAction: "Review the event details and register if it supports your current placement goals.",
    reason: matched.length
      ? `Because you liked or listed ${matched.slice(0, 3).join(", ")}, this event is a strong campus growth match.`
      : `Profile data is still limited, so this is ranked by branch/year fit and career relevance.`
  };
}

export function scoreCompany(profile: Profile, company: Company, latestResume?: ResumeReport | null) {
  const requiredSkills = parseList(company.requiredSkills);
  const eligibleBranches = parseList(company.eligibleBranches);
  const skills = parseList(profile.skills);
  const resumeSkills = parseList(latestResume?.extractedSkills);
  const combinedSkills = [...new Set([...skills, ...resumeSkills])];
  const skillScore = overlapScore(combinedSkills, requiredSkills);
  const branchScore = eligibleBranches.includes(profile.branch) ? 25 : 0;
  const cgpaScore = profile.cgpa >= company.minCgpa ? 20 : Math.max(0, Math.round((profile.cgpa / company.minCgpa) * 20));
  const backlogScore = profile.backlogs <= company.maxBacklogs ? 15 : 0;
  const resumeBoost = latestResume?.score ? Math.min(10, Math.round(latestResume.score / 12)) : 0;
  const score = Math.min(100, Math.round(skillScore * 0.4 + branchScore + cgpaScore + backlogScore + resumeBoost));
  const missing = requiredSkills.filter((skill) => !combinedSkills.map(normalize).includes(normalize(skill)));
  const blockers = [
    !eligibleBranches.includes(profile.branch) ? `Branch not eligible. Open to ${eligibleBranches.join(", ")}.` : "",
    profile.cgpa < company.minCgpa ? `Needs CGPA ${company.minCgpa}+.` : "",
    profile.backlogs > company.maxBacklogs ? `Backlogs must be ${company.maxBacklogs} or fewer.` : ""
  ].filter(Boolean);
  const eligible = blockers.length === 0;
  const strengths = [
    eligibleBranches.includes(profile.branch) ? "Branch criteria met" : "",
    profile.cgpa >= company.minCgpa ? "CGPA criteria met" : "",
    profile.backlogs <= company.maxBacklogs ? "Backlog criteria met" : "",
    requiredSkills.filter((skill) => combinedSkills.map(normalize).includes(normalize(skill))).length
      ? `Skill overlap with ${requiredSkills.filter((skill) => combinedSkills.map(normalize).includes(normalize(skill))).slice(0, 3).join(", ")}`
      : ""
  ].filter(Boolean);

  return {
    score,
    eligibilityStatus: eligible ? "Eligible" : "Not eligible yet",
    strengths,
    missingRequirements: [...blockers, ...missing.map((skill) => `Missing skill: ${skill}`)],
    nextAction: eligible ? "Apply before the deadline and prepare for the listed process stages." : blockers[0] || `Improve ${missing[0]} before applying.`,
    reason: missing.length
      ? `You meet key eligibility signals, but ${missing.slice(0, 3).join(", ")} would improve your match.`
      : `Strong match: your branch, CGPA, backlog status, and core skills align with this drive.`
  };
}

export function buildEventRecommendations(profile: Profile, events: Event[], activity: EventActivity = {}) {
  return events
    .filter((event) => !activity.registrations?.some((registration) => registration.eventId === event.id))
    .map((event) => ({
      type: "EVENT" as const,
      targetId: event.id,
      title: event.title,
      event,
      ...scoreEvent(profile, event, activity)
    }))
    .sort((a, b) => b.score - a.score);
}

export function buildCompanyRecommendations(profile: Profile, companies: Company[], latestResume?: ResumeReport | null, appliedCompanyIds: string[] = []) {
  return companies
    .filter((company) => !appliedCompanyIds.includes(company.id))
    .map((company) => ({
      type: "COMPANY" as const,
      targetId: company.id,
      title: `${company.name} - ${company.role}`,
      company,
      ...scoreCompany(profile, company, latestResume)
    }))
    .sort((a, b) => b.score - a.score);
}
