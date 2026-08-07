import { Router } from "express";
import { prisma } from "../lib/prisma";
import { authenticate } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { HttpError } from "../middleware/error";
import { WatchStatus } from "@prisma/client";
import { z } from "zod";

const router = Router();

const bookmarkSchema = z.object({
  animeId: z.string().min(1),
  status: z.nativeEnum(WatchStatus),
});

router.get("/me", authenticate, async (req, res) => {
  const [history, bookmarks] = await Promise.all([
    prisma.watchHistory.findMany({
      where: { userId: req.user!.id },
      orderBy: { updatedAt: "desc" },
      take: 30,
      include: { anime: { select: { id: true, slug: true, title: true, poster: true } } },
    }),
    prisma.bookmark.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      include: { anime: { select: { id: true, slug: true, title: true, poster: true, year: true } } },
    }),
  ]);

  res.json({
    success: true,
    data: {
      history: history.map((h) => ({
        animeId: h.animeId,
        animeSlug: h.anime.slug,
        animeTitle: h.anime.title,
        poster: h.anime.poster,
        position: h.position,
        updatedAt: h.updatedAt,
      })),
      bookmarks: bookmarks.map((b) => ({
        id: b.id,
        animeId: b.animeId,
        animeSlug: b.anime.slug,
        animeTitle: b.anime.title,
        poster: b.anime.poster,
        year: b.anime.year,
        status: b.status,
        createdAt: b.createdAt,
      })),
    },
  });
});

router.post("/bookmarks", authenticate, validate(bookmarkSchema), async (req, res) => {
  const { animeId, status } = req.body;
  const anime = await prisma.anime.findUnique({ where: { id: animeId }, select: { id: true } });
  if (!anime) throw new HttpError(404, "Anime not found");

  await prisma.bookmark.upsert({
    where: { userId_animeId: { userId: req.user!.id, animeId } },
    create: { userId: req.user!.id, animeId, status },
    update: { status },
  });
  res.json({ success: true });
});

router.delete("/bookmarks/:animeId", authenticate, async (req, res) => {
  await prisma.bookmark.deleteMany({
    where: { userId: req.user!.id, animeId: req.params.animeId },
  });
  res.json({ success: true });
});

router.delete("/history/:animeId", authenticate, async (req, res) => {
  await prisma.watchHistory.deleteMany({
    where: { userId: req.user!.id, animeId: req.params.animeId },
  });
  res.json({ success: true });
});

router.get("/:username", async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { username: req.params.username },
    select: {
      id: true,
      username: true,
      avatar: true,
      bio: true,
      profilePublic: true,
      createdAt: true,
      _count: { select: { reviews: true, followers: true, follows: true } },
    },
  });
  if (!user) throw new HttpError(404, "User not found");

  if (!user.profilePublic) {
    res.json({
      success: true,
      data: { ...user, private: true, reviews: [] },
    });
    return;
  }

  const reviews = await prisma.review.findMany({
    where: { userId: user.id, published: true },
    orderBy: { createdAt: "desc" },
    take: 12,
    include: { anime: { select: { id: true, slug: true, title: true, poster: true } } },
  });

  res.json({ success: true, data: { ...user, private: false, reviews } });
});

export default router;
