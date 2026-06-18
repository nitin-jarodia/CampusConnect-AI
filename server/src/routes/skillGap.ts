import { Router } from "express";
import { z } from "zod";
import { parseList } from "../lib/json.js";
import { prisma } from "../lib/prisma.js";
import { analyzeSkillGap, targetRoles } from "../services/skillGap.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";

export const skillGapRouter = Router();

skillGapRouter.get("/", requireAuth, async (req: AuthRequest, res) => {
  const profile = await prisma.profile.findUnique({ where: { userId: req.user!.id } });
  const role = String(req.query.role || profile?.targetRole || "Software Engineer");
  const result = analyzeSkillGap(parseList(profile?.skills), role);
  return res.json({ ...result, targetRoles });
});

skillGapRouter.post("/", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const input = z.object({ targetRole: z.string().min(2) }).parse(req.body);
    const profile = await prisma.profile.findUnique({ where: { userId: req.user!.id } });
    const result = analyzeSkillGap(parseList(profile?.skills), input.targetRole);
    return res.json({ ...result, targetRoles });
  } catch (error) {
    return next(error);
  }
});
