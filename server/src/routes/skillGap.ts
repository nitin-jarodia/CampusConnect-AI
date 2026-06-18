import { Router } from "express";
import { z } from "zod";
import { parseList } from "../lib/json.js";
import { prisma } from "../lib/prisma.js";
import { analyzeSkillGap, generateCareerRoadmap, targetRoles } from "../services/skillGap.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";

export const skillGapRouter = Router();

skillGapRouter.get("/", requireAuth, async (req: AuthRequest, res) => {
  const [profile, latestResume] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: req.user!.id } }),
    prisma.resumeReport.findFirst({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" } })
  ]);
  const role = String(req.query.role || profile?.targetRole || "Software Engineer");
  const result = analyzeSkillGap(parseList(profile?.skills), role, parseList(latestResume?.extractedSkills));
  const roadmap = generateCareerRoadmap({
    targetRole: role,
    currentSkills: parseList(profile?.skills),
    resumeSkills: parseList(latestResume?.extractedSkills),
    year: profile?.year,
    resumeScore: latestResume?.score
  });
  return res.json({ ...result, roadmapPlan: roadmap, targetRoles });
});

skillGapRouter.post("/", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const input = z.object({ targetRole: z.string().min(2) }).parse(req.body);
    const [profile, latestResume] = await Promise.all([
      prisma.profile.findUnique({ where: { userId: req.user!.id } }),
      prisma.resumeReport.findFirst({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" } })
    ]);
    const result = analyzeSkillGap(parseList(profile?.skills), input.targetRole, parseList(latestResume?.extractedSkills));
    const roadmap = generateCareerRoadmap({
      targetRole: input.targetRole,
      currentSkills: parseList(profile?.skills),
      resumeSkills: parseList(latestResume?.extractedSkills),
      year: profile?.year,
      resumeScore: latestResume?.score
    });
    return res.json({ ...result, roadmapPlan: roadmap, targetRoles });
  } catch (error) {
    return next(error);
  }
});
