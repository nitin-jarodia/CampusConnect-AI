import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { buildCompanyRecommendations, buildEventRecommendations } from "../services/recommendationEngine.js";
import { buildReadinessScore, buildWeeklyActionPlan } from "../services/intelligence.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";

export const recommendationsRouter = Router();

recommendationsRouter.use(requireAuth);

recommendationsRouter.get("/", async (req: AuthRequest, res) => {
  const profile = await prisma.profile.findUnique({ where: { userId: req.user!.id } });
  if (!profile) return res.json({ items: [] });

  const [events, companies, latestResume, registrations, bookmarks, applications] = await Promise.all([
    prisma.event.findMany({
      where: { status: "PUBLISHED", startsAt: { gte: new Date() } },
      include: { registrations: true, bookmarks: true },
      take: 20
    }),
    prisma.company.findMany({ where: { status: "OPEN", deadline: { gte: new Date() } }, take: 20 }),
    prisma.resumeReport.findFirst({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" } }),
    prisma.eventRegistration.findMany({ where: { userId: req.user!.id }, include: { event: true } }),
    prisma.eventBookmark.findMany({ where: { userId: req.user!.id }, include: { event: true } }),
    prisma.companyApplication.findMany({ where: { userId: req.user!.id } })
  ]);

  const eventRecommendations = buildEventRecommendations(profile, events, { registrations, bookmarks }).filter((item) => item.score >= 30);
  const companyRecommendations = buildCompanyRecommendations(
    profile,
    companies,
    latestResume,
    applications.map((application) => application.companyId)
  ).filter((item) => item.score >= 30);

  const items = [...eventRecommendations, ...companyRecommendations].sort((a, b) => b.score - a.score).slice(0, 12);

  await prisma.recommendation.deleteMany({ where: { userId: req.user!.id } });
  await prisma.recommendation.createMany({
    data: items.map((item) => ({
      userId: req.user!.id,
      type: item.type,
      targetId: item.targetId,
      title: item.title,
      score: item.score,
      reason: item.reason
    }))
  });

  return res.json({
    items,
    eventRecommendations: eventRecommendations.slice(0, 8),
    companyRecommendations: companyRecommendations.slice(0, 8),
    readiness: buildReadinessScore({ profile, latestResume, companies, registeredEventsCount: registrations.length }),
    weeklyPlan: buildWeeklyActionPlan({ profile, latestResume, companies, events })
  });
});
