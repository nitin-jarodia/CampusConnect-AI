import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { serializeCompany, serializeEvent, serializeProfile, serializeResumeReport } from "../lib/serializers.js";
import { buildCompanyRecommendations, buildEventRecommendations } from "../services/recommendationEngine.js";
import { buildReadinessScore, buildSmartAlerts, buildWeeklyActionPlan } from "../services/intelligence.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";

export const dashboardRouter = Router();

dashboardRouter.get("/", requireAuth, async (req: AuthRequest, res) => {
  const profile = await prisma.profile.findUnique({ where: { userId: req.user!.id } });
  const [registeredEvents, companies, upcomingEvents, latestResume, notifications, registrations, bookmarks, applications] = await Promise.all([
    prisma.event.findMany({
      where: { registrations: { some: { userId: req.user!.id, status: { in: ["REGISTERED", "WAITLISTED"] } } } },
      include: { registrations: true, bookmarks: true },
      orderBy: { startsAt: "asc" },
      take: 4
    }),
    prisma.company.findMany({ where: { status: "OPEN", deadline: { gte: new Date() } }, take: 10, orderBy: { deadline: "asc" } }),
    prisma.event.findMany({ where: { status: "PUBLISHED", startsAt: { gte: new Date() } }, take: 10, orderBy: { startsAt: "asc" } }),
    prisma.resumeReport.findFirst({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" } }),
    prisma.notification.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" }, take: 6 }),
    prisma.eventRegistration.findMany({ where: { userId: req.user!.id }, include: { event: true } }),
    prisma.eventBookmark.findMany({ where: { userId: req.user!.id }, include: { event: true } }),
    prisma.companyApplication.findMany({ where: { userId: req.user!.id } })
  ]);

  const eventRecommendations = profile ? buildEventRecommendations(profile, upcomingEvents, { registrations, bookmarks }).slice(0, 4) : [];
  const companyRecommendations = profile
    ? buildCompanyRecommendations(
        profile,
        companies,
        latestResume,
        applications.map((application) => application.companyId)
      ).slice(0, 4)
    : [];
  const recommendations = [...eventRecommendations, ...companyRecommendations].sort((a, b) => b.score - a.score).slice(0, 6);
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
    eventRecommendations,
    companyRecommendations,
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
