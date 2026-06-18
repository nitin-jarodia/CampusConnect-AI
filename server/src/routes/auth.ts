import { Router } from "express";
import { Role } from "@prisma/client";
import { z } from "zod";
import { hashPassword, signToken, verifyPassword } from "../lib/auth.js";
import { prisma } from "../lib/prisma.js";
import { publicUser, serializeProfile } from "../lib/serializers.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";

export const authRouter = Router();

const authSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.nativeEnum(Role).optional()
});

authRouter.post("/register", async (req, res, next) => {
  try {
    const input = authSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });

    if (existing) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const user = await prisma.user.create({
      data: {
        name: input.name || input.email.split("@")[0],
        email: input.email.toLowerCase(),
        passwordHash: await hashPassword(input.password),
        role: input.role || "STUDENT",
        profile:
          (input.role || "STUDENT") === "STUDENT"
            ? {
                create: {
                  branch: "Computer Science",
                  year: 3,
                  cgpa: 8,
                  interests: JSON.stringify(["AI", "Web Development"]),
                  skills: JSON.stringify(["JavaScript", "React", "Git"])
                }
              }
            : undefined
      },
      include: { profile: true }
    });

    return res.status(201).json({
      token: signToken(user),
      user: publicUser(user),
      profile: serializeProfile(user.profile)
    });
  } catch (error) {
    return next(error);
  }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const input = authSchema.pick({ email: true, password: true }).parse(req.body);
    const user = await prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
      include: { profile: true }
    });

    if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    return res.json({
      token: signToken(user),
      user: publicUser(user),
      profile: serializeProfile(user.profile)
    });
  } catch (error) {
    return next(error);
  }
});

authRouter.get("/me", requireAuth, async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    include: { profile: true }
  });

  return res.json({
    user: publicUser(user!),
    profile: serializeProfile(user!.profile)
  });
});
