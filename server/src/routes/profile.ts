import { Router } from "express";
import { z } from "zod";
import { stringifyList } from "../lib/json.js";
import { prisma } from "../lib/prisma.js";
import { serializeProfile } from "../lib/serializers.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";

export const profileRouter = Router();

const profileSchema = z.object({
  name: z.string().min(2).max(80),
  branch: z.string().min(2),
  year: z.coerce.number().int().min(1).max(5),
  cgpa: z.coerce.number().min(0).max(10),
  backlogs: z.coerce.number().int().min(0).default(0),
  interests: z.array(z.string()).default([]),
  skills: z.array(z.string()).default([]),
  projects: z.array(z.string()).default([]),
  certifications: z.array(z.string()).default([]),
  targetRole: z.string().min(2).default("Software Engineer")
});

function completion(input: z.infer<typeof profileSchema>) {
  const fields = [
    input.name,
    input.branch,
    input.year,
    input.cgpa,
    input.interests.length,
    input.skills.length,
    input.projects.length,
    input.certifications.length,
    input.targetRole
  ];
  return Math.round((fields.filter(Boolean).length / fields.length) * 100);
}

profileRouter.use(requireAuth);

profileRouter.get("/", async (req: AuthRequest, res) => {
  const profile = await prisma.profile.findUnique({ where: { userId: req.user!.id } });
  return res.json({ profile: serializeProfile(profile), user: { name: req.user!.name, email: req.user!.email } });
});

profileRouter.put("/", async (req: AuthRequest, res, next) => {
  try {
    const input = profileSchema.parse(req.body);
    await prisma.user.update({
      where: { id: req.user!.id },
      data: { name: input.name.trim() }
    });
    const profile = await prisma.profile.upsert({
      where: { userId: req.user!.id },
      create: {
        userId: req.user!.id,
        branch: input.branch,
        year: input.year,
        cgpa: input.cgpa,
        backlogs: input.backlogs,
        interests: stringifyList(input.interests),
        skills: stringifyList(input.skills),
        projects: stringifyList(input.projects),
        certifications: stringifyList(input.certifications),
        targetRole: input.targetRole,
        completion: completion(input)
      },
      update: {
        branch: input.branch,
        year: input.year,
        cgpa: input.cgpa,
        backlogs: input.backlogs,
        interests: stringifyList(input.interests),
        skills: stringifyList(input.skills),
        projects: stringifyList(input.projects),
        certifications: stringifyList(input.certifications),
        targetRole: input.targetRole,
        completion: completion(input)
      }
    });

    return res.json({ profile: serializeProfile(profile) });
  } catch (error) {
    return next(error);
  }
});
