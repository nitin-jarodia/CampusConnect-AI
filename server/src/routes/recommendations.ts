import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { scoreCompany, scoreEvent } from "../services/recommendationEngine.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";

export const recommendationsRouter = Router();

recommendationsRouter.use(requireAuth);

recommendationsRouter.get("/", async (req: AuthRequest, res) => {
  const profile = await prisma.profile.findUnique({ where: { userId: req.user!.id } });
  if (!profile) return res.json({ items: [] });

  const [events, companies] = await Promise.all([
    prisma.event.findMany({
      where: { status: "PUBLISHED", startsAt: { gte: new Date() } },
      include: { registrations: true, bookmarks: true },
      take: 20
    }),
    prisma.company.findMany({ where: { status: "OPEN", deadline: { gte: new Date() } }, take: 20 })
  ]);

  const eventRecommendations = events
    .map((event) => ({ type: "EVENT", targetId: event.id, title: event.title, ...scoreEvent(profile, event) }))
    .filter((item) => item.score >= 35);
  const companyRecommendations = companies
    .map((company) => ({ type: "COMPANY", targetId: company.id, title: `${company.name} - ${company.role}`, ...scoreCompany(profile, company) }))
    .filter((item) => item.score >= 35);

  const items = [...eventRecommendations, ...companyRecommendations].sort((a, b) => b.score - a.score).slice(0, 12);

  await prisma.recommendation.deleteMany({ where: { userId: req.user!.id } });
  await prisma.recommendation.createMany({ data: items.map((item) => ({ ...item, userId: req.user!.id })) });

  return res.json({ items });
});
