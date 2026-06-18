import { Router } from "express";
import { Role } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { parseList } from "../lib/json.js";
import { publicUser } from "../lib/serializers.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole(Role.SUPER_ADMIN, Role.PLACEMENT_ADMIN));

adminRouter.get("/analytics", async (_req, res) => {
  const [users, events, eventRegistrations, companies, applications, profiles] = await Promise.all([
    prisma.user.findMany(),
    prisma.event.findMany({ include: { registrations: true } }),
    prisma.eventRegistration.count(),
    prisma.company.findMany({ include: { applications: true } }),
    prisma.companyApplication.count(),
    prisma.profile.findMany()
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
