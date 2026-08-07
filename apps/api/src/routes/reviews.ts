import { Router } from "express";
import { prisma } from "../lib/prisma";
import { authenticate } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { commentRateLimiter } from "../middleware/rateLimit";
import { HttpError } from "../middleware/error";
import { paginationQuerySchema } from "@animeflix/shared";
import { z } from "zod";

const router = Router();

const createReviewSchema = z.object({
  animeId: z.string().min(1),
  title: z.string().max(200).optional(),
  body: z.string().min(10).max(10000),
  score: z.coerce.number().int().min(1).max(10),
  isSpoiler: z.boolean().default(false),
});

const rateSchema = z.object({
  animeId: z.string().min(1),
  score: z.coerce.number().int().min(1).max(10),
});

router.get("/:animeId", validate(paginationQuerySchema, "query"), async (req, res) => {
  const { page = 1, pageSize = 10 } = req.query as any;
  const [total, items] = await Promise.all([
    prisma.review.count({ where: { animeId: req.params.animeId, published: true } }),
    prisma.review.findMany({
      where: { animeId: req.params.animeId, published: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { user: { select: { id: true, username: true, avatar: true } } },
    }),
  ]);
  res.json({
    success: true,
    data: items,
    meta: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
  });
});

router.post("/", authenticate, commentRateLimiter, validate(createReviewSchema), async (req, res) => {
  const { animeId, title, body, score, isSpoiler } = req.body;

  const anime = await prisma.anime.findUnique({ where: { id: animeId }, select: { id: true } });
  if (!anime) throw new HttpError(404, "Anime not found");

  const review = await prisma.$transaction(async (tx) => {
    const existing = await tx.review.findUnique({
      where: { animeId_userId: { animeId, userId: req.user!.id } },
    });

    const saved = await tx.review.upsert({
      where: { animeId_userId: { animeId, userId: req.user!.id } },
      create: { animeId, userId: req.user!.id, title, body, score, isSpoiler },
      update: { title, body, score, isSpoiler },
    });

    if (!existing) {
      const agg = await tx.review.aggregate({
        where: { animeId },
        _avg: { score: true },
        _count: { score: true },
      });
      await tx.anime.update({
        where: { id: animeId },
        data: { rating: agg._avg.score ?? 0, ratingCount: agg._count.score },
      });
    }
    return saved;
  });

  res.status(201).json({ success: true, data: review });
});

router.post("/rate", authenticate, validate(rateSchema), async (req, res) => {
  const { animeId, score } = req.body;
  await prisma.rating.upsert({
    where: { animeId_userId: { animeId, userId: req.user!.id } },
    create: { animeId, userId: req.user!.id, score },
    update: { score },
  });
  res.json({ success: true });
});

export default router;
