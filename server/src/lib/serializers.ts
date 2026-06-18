import type {
  Company,
  Event,
  EventBookmark,
  EventRegistration,
  Profile,
  ResumeReport,
  User
} from "@prisma/client";
import { parseList } from "./json.js";
import { buildPlacementMatch } from "../services/intelligence.js";

export function publicUser(user: User) {
  const { passwordHash: _passwordHash, ...safe } = user;
  return safe;
}

export function serializeProfile(profile: Profile | null) {
  if (!profile) return null;
  return {
    ...profile,
    interests: parseList(profile.interests),
    skills: parseList(profile.skills),
    projects: parseList(profile.projects),
    certifications: parseList(profile.certifications)
  };
}

export function serializeEvent(
  event: Event & {
    registrations?: EventRegistration[];
    bookmarks?: EventBookmark[];
  },
  currentUserId?: string
) {
  const registeredCount = event.registrations?.filter((item) => item.status !== "CANCELLED").length ?? 0;
  return {
    ...event,
    tags: parseList(event.tags),
    branchEligibility: parseList(event.branchEligibility),
    registeredCount,
    seatsLeft: Math.max(event.seats - registeredCount, 0),
    isRegistered: currentUserId ? event.registrations?.some((item) => item.userId === currentUserId) ?? false : false,
    isBookmarked: currentUserId ? event.bookmarks?.some((item) => item.userId === currentUserId) ?? false : false
  };
}

export function serializeCompany(company: Company, profile?: Profile | null, applied = false) {
  const eligibleBranches = parseList(company.eligibleBranches);
  const requiredSkills = parseList(company.requiredSkills);
  const profileSkills = parseList(profile?.skills);
  const missingSkills = requiredSkills.filter(
    (skill) => !profileSkills.some((candidate) => candidate.toLowerCase() === skill.toLowerCase())
  );
  const match = buildPlacementMatch(company, profile);
  const eligibility = profile
    ? {
        eligible: Boolean(match?.eligible),
        reasons: [
          match?.strengths[0] || (eligibleBranches.length ? `Open to ${eligibleBranches.join(", ")}` : "Open to all branches"),
          profile.cgpa >= company.minCgpa ? "CGPA criteria met" : `Needs CGPA ${company.minCgpa}+`,
          profile.backlogs <= company.maxBacklogs ? "Backlog criteria met" : `Max ${company.maxBacklogs} backlogs allowed`,
          missingSkills.length ? `Add ${missingSkills.slice(0, 3).join(", ")}` : "Core skills match"
        ],
        missingSkills,
        match
      }
    : null;

  return {
    ...company,
    processStages: parseList(company.processStages),
    eligibleBranches,
    requiredSkills,
    applied,
    match,
    eligibility
  };
}

export function serializeResumeReport(report: ResumeReport) {
  return {
    ...report,
    extractedSkills: parseList(report.extractedSkills),
    missingSections: parseList(report.missingSections),
    strengths: parseList(report.strengths),
    improvements: parseList(report.improvements)
  };
}
