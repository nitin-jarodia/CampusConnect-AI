import "dotenv/config";
import express from "express";
import cors from "cors";
import { adminRouter } from "./routes/admin.js";
import { authRouter } from "./routes/auth.js";
import { companiesRouter } from "./routes/companies.js";
import { dashboardRouter } from "./routes/dashboard.js";
import { eventsRouter } from "./routes/events.js";
import { notificationsRouter } from "./routes/notifications.js";
import { profileRouter } from "./routes/profile.js";
import { recommendationsRouter } from "./routes/recommendations.js";
import { resumeRouter } from "./routes/resume.js";
import { skillGapRouter } from "./routes/skillGap.js";
import { errorHandler, notFound } from "./middleware/error.js";

const app = express();
const port = Number(process.env.PORT || 4000);

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    credentials: true
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, product: "CampusConnect AI" });
});

app.use("/api/auth", authRouter);
app.use("/api/profile", profileRouter);
app.use("/api/events", eventsRouter);
app.use("/api/companies", companiesRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/recommendations", recommendationsRouter);
app.use("/api/resume", resumeRouter);
app.use("/api/skill-gap", skillGapRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/admin", adminRouter);
app.use(notFound);
app.use(errorHandler);

app.listen(port, () => {
  console.log(`CampusConnect AI API running on http://localhost:${port}`);
});
