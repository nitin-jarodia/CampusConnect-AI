import { Router } from "express";
import { Role } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { parseList, stringifyList } from "../lib/json.js";
import { publicUser } from "../lib/serializers.js";
import { requireAuth, requireRole, type AuthRequest } from "../middleware/auth.js";
import { buildPlacementMatch, buildReadinessScore } from "../services/intelligence.js";

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole(Role.SUPER_ADMIN, Role.PLACEMENT_ADMIN, Role.ORGANIZER));

adminRouter.get("/analytics", async (req: AuthRequest, res) => {
  const [users, events, eventRegistrations, companies, applications, profiles, resumes] = await Promise.all([
    prisma.user.findMany(),
    prisma.event.findMany({ include: { registrations: true } }),
    prisma.eventRegistration.count(),
    prisma.company.findMany({ include: { applications: true } }),
    prisma.companyApplication.count(),
    prisma.profile.findMany(),
    prisma.resumeReport.findMany({ orderBy: { createdAt: "desc" } })
  ]);

  const skillCounts = profiles
    .flatMap((profile) => parseList(profile.skills))
    .reduce<Record<string, number>>((acc, skill) => {
      acc[skill] = (acc[skill] || 0) + 1;
      return acc;
    }, {});
  const categoryCounts = events.reduce<Record<string, number>>((acc, event) => {
    acc[event.category] = (acc[event.category] || 0) + event.registrations.length;
    return acc;
  }, {});
  const branchEligibility = companies.map((company) => ({
    id: company.id,
    name: company.name,
    branches: parseList(company.eligibleBranches).map((branch) => ({
      branch,
      eligibleStudents: profiles.filter((profile) => profile.branch === branch && buildPlacementMatch(company, profile)?.eligible).length
    }))
  }));

  return res.json({
    totals: {
      users: users.length,
      events: events.length,
      registrations: eventRegistrations,
      companies: companies.length,
      applications
    },
    popularEvents: events
      .map((event) => ({ id: event.id, title: event.title, registrations: event.registrations.length }))
      .sort((a, b) => b.registrations - a.registrations)
      .slice(0, 5),
    popularCompanies: companies
      .map((company) => ({ id: company.id, name: company.name, applications: company.applications.length }))
      .sort((a, b) => b.applications - a.applications)
      .slice(0, 5),
    commonSkills: Object.entries(skillCounts)
      .map(([skill, count]) => ({ skill, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
    roleDashboard:
      req.user!.role === Role.ORGANIZER
        ? {
            type: "ORGANIZER",
            myEvents: events
              .filter((event) => event.organizerId === req.user!.id)
              .map((event) => ({
                id: event.id,
                title: event.title,
                seats: event.seats,
                registrations: event.registrations.length,
                attendanceMarked: event.registrations.filter((item) => item.status === "ATTENDED").length,
                fillRate: Math.round((event.registrations.length / event.seats) * 100),
                status: event.status,
                category: event.category,
                startsAt: event.startsAt
              }))
              .sort((a, b) => b.registrations - a.registrations),
            nextAction: "Review registrations, export participant lists, and mark attendance after events."
          }
        : req.user!.role === Role.PLACEMENT_ADMIN
          ? {
              type: "PLACEMENT_ADMIN",
              drives: companies.map((company) => {
                const eligibleStudents = profiles.filter((profile) => buildPlacementMatch(company, profile)?.eligible);
                return {
                  id: company.id,
                  name: company.name,
                  role: company.role,
                  applications: company.applications.length,
                  eligibleStudents: eligibleStudents.length,
                  deadline: company.deadline
                };
              }),
              topRisks: companies
                .filter((company) => company.applications.length === 0)
                .map((company) => `${company.name} has no applications yet.`)
                .slice(0, 4),
              branchEligibility
            }
          : {
              type: "SUPER_ADMIN",
              readinessBands: profiles.reduce(
                (acc, profile) => {
                  const latestResume = resumes.find((resume) => resume.userId === profile.userId) ?? null;
                  const readiness = buildReadinessScore({
                    profile,
                    latestResume,
                    companies,
                    registeredEventsCount: events.filter((event) => event.registrations.some((item) => item.userId === profile.userId)).length
                  });
                  if (readiness.score >= 85) acc.ready += 1;
                  else if (readiness.score >= 70) acc.nearlyReady += 1;
                  else acc.needsWork += 1;
                  return acc;
                },
                { ready: 0, nearlyReady: 0, needsWork: 0 }
              ),
              moderationQueue: events.filter((event) => event.status === "DRAFT").length
            },
    engagement: {
      registrationsPerEvent: events.length ? Math.round((eventRegistrations / events.length) * 10) / 10 : 0,
      applicationsPerCompany: companies.length ? Math.round((applications / companies.length) * 10) / 10 : 0
    },
    eventCategoryEngagement: Object.entries(categoryCounts)
      .map(([category, registrations]) => ({ category, registrations }))
      .sort((a, b) => b.registrations - a.registrations)
  });
});

adminRouter.get("/users", async (_req, res) => {
  const users = await prisma.user.findMany({ include: { profile: true }, orderBy: { createdAt: "desc" } });
  return res.json({ users: users.map(publicUser) });
});

const adminEventSchema = z.object({
  title: z.string().min(3),
  category: z.string().min(2),
  club: z.string().min(2),
  description: z.string().min(10),
  venue: z.string().min(2),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  seats: z.coerce.number().int().min(1),
  branchEligibility: z.array(z.string()).default([]),
  minYear: z.coerce.number().int().min(1).max(5).optional().nullable(),
  maxYear: z.coerce.number().int().min(1).max(5).optional().nullable(),
  tags: z.array(z.string()).default([])
});

adminRouter.get("/organizer/events", requireRole(Role.ORGANIZER, Role.SUPER_ADMIN), async (req: AuthRequest, res) => {
  const events = await prisma.event.findMany({
    where: req.user!.role === Role.SUPER_ADMIN ? undefined : { organizerId: req.user!.id },
    include: { registrations: { include: { user: { include: { profile: true } } } }, bookmarks: true },
    orderBy: { startsAt: "asc" }
  });
  return res.json({ events });
});

adminRouter.post("/organizer/events", requireRole(Role.ORGANIZER, Role.SUPER_ADMIN), async (req: AuthRequest, res, next) => {
  try {
    const input = adminEventSchema.parse(req.body);
    const event = await prisma.event.create({
      data: {
        ...input,
        organizerId: req.user!.id,
        branchEligibility: stringifyList(input.branchEligibility),
        tags: stringifyList(input.tags)
      }
    });
    return res.status(201).json({ event });
  } catch (error) {
    return next(error);
  }
});

adminRouter.patch("/organizer/registrations/:id/attendance", requireRole(Role.ORGANIZER, Role.SUPER_ADMIN), async (req, res) => {
  const registration = await prisma.eventRegistration.update({
    where: { id: String(req.params.id) },
    data: { status: "ATTENDED" }
  });
  return res.json({ registration });
});

adminRouter.post("/organizer/announcements", requireRole(Role.ORGANIZER, Role.SUPER_ADMIN), async (req: AuthRequest, res, next) => {
  try {
    const input = z.object({ title: z.string().min(3), body: z.string().min(10), audience: z.string().default("EVENT_PARTICIPANTS") }).parse(req.body);
    const announcement = await prisma.announcement.create({
      data: {
        authorId: req.user!.id,
        audience: input.audience,
        title: input.title,
        body: input.body
      }
    });
    return res.status(201).json({ announcement });
  } catch (error) {
    return next(error);
  }
});

adminRouter.get("/placement/drives", requireRole(Role.PLACEMENT_ADMIN, Role.SUPER_ADMIN), async (_req, res) => {
  const drives = await prisma.company.findMany({
    include: { applications: { include: { user: { include: { profile: true } } } } },
    orderBy: { deadline: "asc" }
  });
  return res.json({ drives });
});
