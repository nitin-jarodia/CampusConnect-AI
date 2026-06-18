export type Role = "STUDENT" | "ORGANIZER" | "PLACEMENT_ADMIN" | "SUPER_ADMIN";

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

export type Profile = {
  id: string;
  branch: string;
  year: number;
  cgpa: number;
  backlogs: number;
  interests: string[];
  skills: string[];
  projects: string[];
  certifications: string[];
  targetRole: string;
  resumeUrl?: string;
  completion: number;
};

export type EventItem = {
  id: string;
  title: string;
  category: string;
  club: string;
  description: string;
  venue: string;
  startsAt: string;
  endsAt: string;
  seats: number;
  seatsLeft: number;
  registeredCount: number;
  branchEligibility: string[];
  tags: string[];
  isRegistered: boolean;
  isBookmarked: boolean;
};

export type Company = {
  id: string;
  name: string;
  role: string;
  packageLpa: number;
  location: string;
  deadline: string;
  description: string;
  processStages: string[];
  eligibleBranches: string[];
  minCgpa: number;
  maxBacklogs: number;
  requiredSkills: string[];
  applied: boolean;
  eligibility?: {
    eligible: boolean;
    reasons: string[];
    missingSkills: string[];
    match?: PlacementMatch;
  };
  match?: PlacementMatch;
};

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

export type Recommendation = {
  type: "EVENT" | "COMPANY";
  targetId: string;
  title: string;
  score: number;
  reason: string;
  strengths?: string[];
  missingRequirements?: string[];
  eligibilityStatus?: string;
  nextAction?: string;
  matchedSignals?: string[];
};

export type ResumeReport = {
  id: string;
  fileName: string;
  score: number;
  extractedSkills: string[];
  missingSections: string[];
  strengths: string[];
  improvements: string[];
  targetRole?: string;
  createdAt: string;
};

export type NotificationItem = {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  actionUrl?: string;
  createdAt: string;
};

export type SmartAlert = {
  type: string;
  title: string;
  message: string;
  priority: "High" | "Medium" | "Low";
  actionUrl?: string;
};

export type WeeklyAction = {
  type: string;
  title: string;
  priority: "High" | "Medium" | "Low";
  reason: string;
  actionUrl?: string;
};

export type ReadinessScore = {
  score: number;
  level: string;
  breakdown: {
    profile: number;
    resume: number;
    skills: number;
    placements: number;
    engagement: number;
  };
  strengths: string[];
  risks: string[];
  nextBestAction: string;
};

export type SkillGapResult = {
  targetRole: string;
  score: number;
  matched: string[];
  missing: string[];
  weakAreas: string[];
  priority: { skill: string; priority: "High" | "Medium" | "Low"; nextStep: string }[];
  explanation: string;
  targetRoles: string[];
  roadmapPlan: {
    targetRole: string;
    readinessScore: number;
    summary: string;
    months: {
      month: string;
      focus: string;
      skills: string[];
      project: string;
      practice: string;
      milestone: string;
    }[];
    milestones: string[];
  };
};
