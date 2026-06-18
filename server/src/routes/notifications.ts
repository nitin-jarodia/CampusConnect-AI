import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { buildSmartAlerts } from "../services/intelligence.js";

export const notificationsRouter = Router();

notificationsRouter.get("/", requireAuth, async (req: AuthRequest, res) => {
  const category = req.query.category ? String(req.query.category).toUpperCase() : undefined;
  const [profile, latestResume, companies, events] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: req.user!.id } }),
    prisma.resumeReport.findFirst({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" } }),
    prisma.company.findMany({ where: { status: "OPEN", deadline: { gte: new Date() } }, orderBy: { deadline: "asc" }, take: 12 }),
    prisma.event.findMany({ where: { status: "PUBLISHED", startsAt: { gte: new Date() } }, orderBy: { startsAt: "asc" }, take: 8 })
  ]);
  const smartAlerts = buildSmartAlerts({ profile, latestResume, companies, events });
  for (const alert of smartAlerts) {
    const existing = await prisma.notification.findFirst({
      where: {
        userId: req.user!.id,
        title: alert.title,
        actionUrl: alert.actionUrl
      }
    });
    if (!existing) {
      await prisma.notification.create({
        data: {
          userId: req.user!.id,
          type: alert.type === "PLACEMENT" ? "PLACEMENT" : alert.type === "EVENT" ? "EVENT" : alert.type === "RESUME" ? "RESUME" : "SYSTEM",
          title: alert.title,
          message: alert.message,
          actionUrl: alert.actionUrl
        }
      });
    }
  }
  const notifications = await prisma.notification.findMany({
    where: {
      userId: req.user!.id,
      type: category && ["EVENT", "PLACEMENT", "RESUME", "ANNOUNCEMENT", "SYSTEM"].includes(category) ? (category as any) : undefined
    },
    orderBy: { createdAt: "desc" },
    take: 50
  });
  return res.json({ notifications, smartAlerts });
});

notificationsRouter.patch("/read-all", requireAuth, async (req: AuthRequest, res) => {
  await prisma.notification.updateMany({
    where: { userId: req.user!.id, read: false },
    data: { read: true }
  });
  return res.json({ ok: true });
});

notificationsRouter.patch("/:id/read", requireAuth, async (req: AuthRequest, res) => {
  const notification = await prisma.notification.findFirst({
    where: { id: String(req.params.id), userId: req.user!.id }
  });

  if (!notification) {
    return res.status(404).json({ message: "Notification not found" });
  }

  const updated = await prisma.notification.update({
    where: { id: notification.id },
    data: { read: true }
  });

  return res.json({ notification: updated });
});
