import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { parseList, stringifyList } from "../lib/json.js";
import { prisma } from "../lib/prisma.js";
import { serializeResumeReport } from "../lib/serializers.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { analyzeResumeFallback, analyzeResumeText } from "../services/resumeAnalyzer.js";

export const resumeRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024 } });

resumeRouter.get("/", requireAuth, async (req: AuthRequest, res) => {
  const reports = await prisma.resumeReport.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: "desc" },
    take: 5
  });
  return res.json({ reports: reports.map(serializeResumeReport) });
});

resumeRouter.post("/analyze", requireAuth, upload.single("resume"), async (req: AuthRequest, res, next) => {
  try {
    const input = z.object({ targetRole: z.string().optional() }).parse(req.body);
    if (!req.file) {
      return res.status(400).json({ message: "Please upload a resume PDF." });
    }
    if (req.file.mimetype !== "application/pdf") {
      return res.status(400).json({ message: "Only PDF resumes are supported." });
    }
    const profile = await prisma.profile.findUnique({ where: { userId: req.user!.id } });
    const targetRole = input.targetRole || profile?.targetRole || "Software Engineer";
    const fileName = req.file?.originalname || "resume.pdf";
    let analysis = analyzeResumeFallback(fileName, targetRole, profile?.skills);

    if (req.file?.buffer) {
      try {
        const { PDFParse } = await import("pdf-parse");
        const parser = new PDFParse({ data: req.file.buffer });
        const parsed = await parser.getText();
        await parser.destroy();
        analysis = analyzeResumeText(parsed.text, targetRole, parseList(profile?.skills));
      } catch {
        analysis = analyzeResumeFallback(fileName, targetRole, profile?.skills);
      }
    }

    const report = await prisma.resumeReport.create({
      data: {
        userId: req.user!.id,
        fileName,
        score: analysis.score,
        extractedSkills: stringifyList(analysis.extractedSkills),
        missingSections: stringifyList(analysis.missingSections),
        strengths: stringifyList(analysis.strengths),
        improvements: stringifyList(analysis.improvements),
        targetRole
      }
    });
    await prisma.profile.update({
      where: { userId: req.user!.id },
      data: { resumeUrl: fileName }
    }).catch(() => undefined);

    await prisma.notification.create({
      data: {
        userId: req.user!.id,
        type: "RESUME",
        title: "Resume analysis ready",
        message: `Your resume scored ${analysis.score}/100 with practical improvement suggestions.`,
        actionUrl: "/resume"
      }
    });

    return res.status(201).json({ report: serializeResumeReport(report) });
  } catch (error) {
    return next(error);
  }
});
