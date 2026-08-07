import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import { env } from "./config/env";
import { apiRateLimiter } from "./middleware/rateLimit";
import { errorHandler, notFoundHandler } from "./middleware/error";

import authRoutes from "./routes/auth";
import animeRoutes from "./routes/anime";
import progressRoutes from "./routes/progress";
import commentRoutes from "./routes/comments";
import reviewRoutes from "./routes/reviews";
import userRoutes from "./routes/users";
import adminRoutes from "./routes/admin";

const app = express();

app.set("trust proxy", 1);

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(",").map((o) => o.trim()),
    credentials: true,
  })
);
app.use(compression());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(cookieParser());
if (env.NODE_ENV === "development") app.use(morgan("dev"));

app.get("/health", (_req, res) => {
  res.json({ success: true, data: { status: "ok", uptime: process.uptime() } });
});

app.use("/api/v1", apiRateLimiter);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/anime", animeRoutes);
app.use("/api/v1/progress", progressRoutes);
app.use("/api/v1/comments", commentRoutes);
app.use("/api/v1/reviews", reviewRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/admin", adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(env.API_PORT, () => {
  console.log(`🎬 AnimeFlix API listening on http://localhost:${env.API_PORT}`);
});
