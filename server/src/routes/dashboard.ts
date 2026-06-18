import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { serializeCompany, serializeEvent, serializeProfile, serializeResumeReport } from "../lib/serializers.js";
import { scoreCompany, scoreEvent } from "../services/recommendationEngine.js";
import { buildReadinessScore, buildSmartAlerts, buildWeeklyActionPlan } from "../services/intelligence.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";

export const dashboardRouter = Router();

dashboardRouter.get("/", requireAuth, async (req: AuthRequest, res) => {
  const profile = await prisma.profile.findUnique({ where: { userId: req.user!.id } });
  const [registeredEvents, companies, upcomingEvents, latestResume, notifications] = await Promise.all([
    prisma.event.findMany({
      where: { registrations: { some: { userId: req.user!.id, status: { in: ["REGISTERED", "WAITLISTED"] } } } },
      include: { registrations: true, bookmarks: true },
      orderBy: { startsAt: "asc" },
      take: 4
    }),
    prisma.company.findMany({ where: { status: "OPEN", deadline: { gte: new Date() } }, take: 10, orderBy: { deadline: "asc" } }),
    prisma.event.findMany({ where: { status: "PUBLISHED", startsAt: { gte: new Date() } }, take: 10, orderBy: { startsAt: "asc" } }),
    prisma.resumeReport.findFirst({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" } }),
    prisma.notification.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" }, take: 6 })
  ]);

  const recommendations = profile
    ? [
        ...upcomingEvents.map((event) => ({
          type: "EVENT",
          targetId: event.id,
          title: event.title,
          ...scoreEvent(profile, event)
        })),
        ...companies.map((company) => ({
          type: "COMPANY",
          targetId: company.id,
          title: `${company.name} - ${company.role}`,
          ...scoreCompany(profile, company)
        }))
      ]
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
    : [];
  const readiness = buildReadinessScore({
    profile,
    latestResume,
    companies,
    registeredEventsCount: registeredEvents.length
  });
  const weeklyPlan = buildWeeklyActionPlan({ profile, latestResume, companies, events: upcomingEvents });
  const smartAlerts = buildSmartAlerts({ profile, latestResume, companies, events: upcomingEvents });

  return res.json({
    profile: serializeProfile(profile),
    registeredEvents: registeredEvents.map((event) => serializeEvent(event, req.user!.id)),
    eligibleCompanies: companies
      .map((company) => serializeCompany(company, profile))
      .filter((company) => company.eligibility?.eligible)
      .slice(0, 5),
    latestResume: latestResume ? serializeResumeReport(latestResume) : null,
    recommendations,
    readiness,
    weeklyPlan,
    smartAlerts,
    notifications,
    stats: {
      upcomingEvents: registeredEvents.length,
      eligibleCompanies: companies.filter((company) => serializeCompany(company, profile).eligibility?.eligible).length,
      unreadNotifications: notifications.filter((item) => !item.read).length,
      profileCompletion: profile?.completion ?? 0,
      resumeScore: latestResume?.score ?? 0
    }
  });
});
