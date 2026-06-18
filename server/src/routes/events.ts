import { Router } from "express";
import { Role } from "@prisma/client";
import { z } from "zod";
import { stringifyList } from "../lib/json.js";
import { prisma } from "../lib/prisma.js";
import { serializeEvent } from "../lib/serializers.js";
import { requireAuth, requireRole, type AuthRequest } from "../middleware/auth.js";

export const eventsRouter = Router();

const eventSchema = z.object({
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

eventsRouter.get("/", requireAuth, async (req: AuthRequest, res) => {
  const { search = "", category, branch, tag, page = "1", limit = "12" } = req.query;
  const take = Math.min(Number(limit) || 12, 50);
  const skip = ((Number(page) || 1) - 1) * take;

  const events = await prisma.event.findMany({
    where: {
      status: "PUBLISHED",
      title: { contains: String(search) },
      category: category ? String(category) : undefined,
      branchEligibility: branch ? { contains: String(branch) } : undefined,
      tags: tag ? { contains: String(tag) } : undefined
    },
    include: { registrations: true, bookmarks: true },
    orderBy: { startsAt: "asc" },
    skip,
    take
  });
  const total = await prisma.event.count({ where: { status: "PUBLISHED" } });

  return res.json({ items: events.map((event) => serializeEvent(event, req.user!.id)), total, page: Number(page) || 1 });
});

eventsRouter.post(
  "/",
  requireAuth,
  requireRole(Role.ORGANIZER, Role.SUPER_ADMIN),
  async (req: AuthRequest, res, next) => {
    try {
      const input = eventSchema.parse(req.body);
      const event = await prisma.event.create({
        data: {
          ...input,
          branchEligibility: stringifyList(input.branchEligibility),
          tags: stringifyList(input.tags),
          organizerId: req.user!.id
        },
        include: { registrations: true, bookmarks: true }
      });

      return res.status(201).json({ event: serializeEvent(event, req.user!.id) });
    } catch (error) {
      return next(error);
    }
  }
);

eventsRouter.get("/:id", requireAuth, async (req: AuthRequest, res) => {
  const eventId = String(req.params.id);
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: { registrations: true, bookmarks: true }
  });

  if (!event) return res.status(404).json({ message: "Event not found" });
  return res.json({ event: serializeEvent(event, req.user!.id) });
});

eventsRouter.put(
  "/:id",
  requireAuth,
  requireRole(Role.ORGANIZER, Role.SUPER_ADMIN),
  async (req: AuthRequest, res, next) => {
    try {
      const eventId = String(req.params.id);
      const input = eventSchema.parse(req.body);
      const event = await prisma.event.update({
        where: { id: eventId },
        data: {
          ...input,
          branchEligibility: stringifyList(input.branchEligibility),
          tags: stringifyList(input.tags)
        },
        include: { registrations: true, bookmarks: true }
      });

      return res.json({ event: serializeEvent(event, req.user!.id) });
    } catch (error) {
      return next(error);
    }
  }
);

eventsRouter.delete("/:id", requireAuth, requireRole(Role.ORGANIZER, Role.SUPER_ADMIN), async (req, res) => {
  await prisma.event.delete({ where: { id: String(req.params.id) } });
  return res.status(204).send();
});

eventsRouter.post("/:id/register", requireAuth, async (req: AuthRequest, res) => {
  const eventId = String(req.params.id);
  const event = await prisma.event.findUnique({ where: { id: eventId }, include: { registrations: true } });
  if (!event) return res.status(404).json({ message: "Event not found" });

  const registeredCount = event.registrations.filter((item) => item.status !== "CANCELLED").length;
  const status = registeredCount >= event.seats ? "WAITLISTED" : "REGISTERED";

  const registration = await prisma.eventRegistration.upsert({
    where: { userId_eventId: { userId: req.user!.id, eventId: event.id } },
    create: { userId: req.user!.id, eventId: event.id, status },
    update: { status }
  });

  await prisma.notification.create({
    data: {
      userId: req.user!.id,
      type: "EVENT",
      title: status === "WAITLISTED" ? "Added to waitlist" : "Event registration confirmed",
      message: `${event.title} is now in your campus schedule.`,
      actionUrl: `/events/${event.id}`
    }
  });

  return res.status(201).json({ registration });
});

eventsRouter.post("/:id/bookmark", requireAuth, async (req: AuthRequest, res) => {
  const eventId = String(req.params.id);
  const existing = await prisma.eventBookmark.findUnique({
    where: { userId_eventId: { userId: req.user!.id, eventId } }
  });

  if (existing) {
    await prisma.eventBookmark.delete({ where: { id: existing.id } });
    return res.json({ bookmarked: false });
  }

  await prisma.eventBookmark.create({ data: { userId: req.user!.id, eventId } });
  return res.status(201).json({ bookmarked: true });
});

eventsRouter.get("/:id/registrations", requireAuth, requireRole(Role.ORGANIZER, Role.SUPER_ADMIN), async (req, res) => {
  const registrations = await prisma.eventRegistration.findMany({
    where: { eventId: String(req.params.id) },
    include: { user: { include: { profile: true } } },
    orderBy: { createdAt: "asc" }
  });
  return res.json({ registrations });
});
