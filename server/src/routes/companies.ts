import { Router } from "express";
import { Role } from "@prisma/client";
import { z } from "zod";
import { stringifyList } from "../lib/json.js";
import { prisma } from "../lib/prisma.js";
import { serializeCompany } from "../lib/serializers.js";
import { requireAuth, requireRole, type AuthRequest } from "../middleware/auth.js";

export const companiesRouter = Router();

const companySchema = z.object({
  name: z.string().min(2),
  logo: z.string().optional().nullable(),
  role: z.string().min(2),
  packageLpa: z.coerce.number().min(0),
  location: z.string().min(2),
  deadline: z.coerce.date(),
  description: z.string().min(10),
  processStages: z.array(z.string()).default([]),
  eligibleBranches: z.array(z.string()).default([]),
  minCgpa: z.coerce.number().min(0).max(10),
  maxBacklogs: z.coerce.number().int().min(0).default(0),
  requiredSkills: z.array(z.string()).default([])
});

companiesRouter.get("/", requireAuth, async (req: AuthRequest, res) => {
  const { search = "", branch, skill, sort = "deadline", eligible, page = "1", limit = "12" } = req.query;
  const take = Math.min(Number(limit) || 12, 50);
  const skip = ((Number(page) || 1) - 1) * take;
  const profile = await prisma.profile.findUnique({ where: { userId: req.user!.id } });
  const applications = await prisma.companyApplication.findMany({ where: { userId: req.user!.id } });
  const appliedIds = new Set(applications.map((application) => application.companyId));

  const where = {
    status: "OPEN",
    OR: String(search)
      ? [
          { name: { contains: String(search) } },
          { role: { contains: String(search) } },
          { description: { contains: String(search) } },
          { requiredSkills: { contains: String(search) } }
        ]
      : undefined,
    eligibleBranches: branch ? { contains: String(branch) } : undefined,
    requiredSkills: skill ? { contains: String(skill) } : undefined
  };
  const orderBy =
    sort === "package"
      ? { packageLpa: "desc" as const }
      : sort === "match" || sort === "eligibility"
        ? { deadline: "asc" as const }
        : { deadline: "asc" as const };

  const allCompanies = await prisma.company.findMany({ where, orderBy });
  const serialized = allCompanies.map((company) => serializeCompany(company, profile, appliedIds.has(company.id)));
  const filtered = eligible === "true" ? serialized.filter((company) => company.eligibility?.eligible) : serialized;
  const sorted = sort === "match" ? filtered.sort((a, b) => (b.match?.score ?? 0) - (a.match?.score ?? 0)) : filtered;
  const total = sorted.length;

  return res.json({
    items: sorted.slice(skip, skip + take),
    total,
    page: Number(page) || 1
  });
});

companiesRouter.post(
  "/",
  requireAuth,
  requireRole(Role.PLACEMENT_ADMIN, Role.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const input = companySchema.parse(req.body);
      const company = await prisma.company.create({
        data: {
          ...input,
          processStages: stringifyList(input.processStages),
          eligibleBranches: stringifyList(input.eligibleBranches),
          requiredSkills: stringifyList(input.requiredSkills)
        }
      });

      return res.status(201).json({ company: serializeCompany(company) });
    } catch (error) {
      return next(error);
    }
  }
);

companiesRouter.get("/:id", requireAuth, async (req: AuthRequest, res) => {
  const companyId = String(req.params.id);
  const [company, profile, application] = await Promise.all([
    prisma.company.findUnique({ where: { id: companyId } }),
    prisma.profile.findUnique({ where: { userId: req.user!.id } }),
    prisma.companyApplication.findUnique({
      where: { userId_companyId: { userId: req.user!.id, companyId } }
    })
  ]);

  if (!company) return res.status(404).json({ message: "Company not found" });
  return res.json({ company: serializeCompany(company, profile, Boolean(application)) });
});

companiesRouter.get("/:id/eligibility", requireAuth, async (req: AuthRequest, res) => {
  const companyId = String(req.params.id);
  const [company, profile, application] = await Promise.all([
    prisma.company.findUnique({ where: { id: companyId } }),
    prisma.profile.findUnique({ where: { userId: req.user!.id } }),
    prisma.companyApplication.findUnique({
      where: { userId_companyId: { userId: req.user!.id, companyId } }
    })
  ]);

  if (!company) return res.status(404).json({ message: "Company not found" });
  const serialized = serializeCompany(company, profile, Boolean(application));
  return res.json({
    company: serialized,
    result: {
      eligible: Boolean(serialized.eligibility?.eligible),
      match: serialized.match,
      reasons: serialized.eligibility?.reasons ?? [],
      missingSkills: serialized.eligibility?.missingSkills ?? [],
      canApply: Boolean(serialized.eligibility?.eligible && !serialized.applied)
    }
  });
});

companiesRouter.put(
  "/:id",
  requireAuth,
  requireRole(Role.PLACEMENT_ADMIN, Role.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const companyId = String(req.params.id);
      const input = companySchema.parse(req.body);
      const company = await prisma.company.update({
        where: { id: companyId },
        data: {
          ...input,
          processStages: stringifyList(input.processStages),
          eligibleBranches: stringifyList(input.eligibleBranches),
          requiredSkills: stringifyList(input.requiredSkills)
        }
      });

      return res.json({ company: serializeCompany(company) });
    } catch (error) {
      return next(error);
    }
  }
);

companiesRouter.post("/:id/apply", requireAuth, async (req: AuthRequest, res) => {
  const companyId = String(req.params.id);
  const [company, profile] = await Promise.all([
    prisma.company.findUnique({ where: { id: companyId } }),
    prisma.profile.findUnique({ where: { userId: req.user!.id } })
  ]);

  if (!company) return res.status(404).json({ message: "Company not found" });
  const eligibility = serializeCompany(company, profile).eligibility;

  if (!eligibility?.eligible) {
    return res.status(400).json({ message: "You are not eligible for this drive yet", eligibility });
  }

  const application = await prisma.companyApplication.upsert({
    where: { userId_companyId: { userId: req.user!.id, companyId: company.id } },
    create: { userId: req.user!.id, companyId: company.id },
    update: { status: "REGISTERED" }
  });

  await prisma.notification.create({
    data: {
      userId: req.user!.id,
      type: "PLACEMENT",
      title: "Placement application submitted",
      message: `You registered for ${company.name} - ${company.role}.`,
      actionUrl: `/placements/${company.id}`
    }
  });

  return res.status(201).json({ application });
});
