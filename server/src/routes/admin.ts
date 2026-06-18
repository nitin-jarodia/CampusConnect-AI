import { Router } from "express";
import { Role } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { parseList } from "../lib/json.js";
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
                fillRate: Math.round((event.registrations.length / event.seats) * 100)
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
                .slice(0, 4)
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
    }
  });
});

adminRouter.get("/users", async (_req, res) => {
  const users = await prisma.user.findMany({ include: { profile: true }, orderBy: { createdAt: "desc" } });
  return res.json({ users: users.map(publicUser) });
});
