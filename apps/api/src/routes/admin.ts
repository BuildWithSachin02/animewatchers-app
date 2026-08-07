import { Router } from "express";
import { prisma } from "../lib/prisma";
import { authenticate, requireRole } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { paginationQuerySchema } from "@animeflix/shared";
import { animeSummary, paginate } from "../lib/serializers";
import { z } from "zod";

const router = Router();
router.use(authenticate, requireRole("ADMIN", "MODERATOR", "EDITOR"));

// ---------------------------------------------------------------------------
// Analytics dashboard
// ---------------------------------------------------------------------------

router.get("/analytics", async (_req, res) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const startOfMonth = new Date(startOfDay);
  startOfMonth.setDate(1);

  const [
    totalUsers,
    usersToday,
    usersThisMonth,
    totalAnime,
    totalEpisodes,
    totalViews,
    watchTimeToday,
    activeToday,
    recentComments,
    topAnime,
    latestUsers,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: startOfDay } } }),
    prisma.user.count({ where: { createdAt: { gte: startOfMonth } } }),
    prisma.anime.count(),
    prisma.episode.count(),
    prisma.anime.aggregate({ _sum: { views: true } }),
    prisma.watchHistory.aggregate({
      _sum: { duration: true },
      where: { updatedAt: { gte: startOfDay } },
    }),
    prisma.user.count({ where: { updatedAt: { gte: startOfDay } } }),
    prisma.comment.count({ where: { createdAt: { gte: startOfDay } } }),
    prisma.anime.findMany({
      orderBy: { views: "desc" },
      take: 10,
      include: {
        genres: { select: { genre: { select: { id: true, name: true, slug: true } } } },
        studio: { select: { id: true, name: true } },
        _count: { select: { episodes: true } },
      },
    }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, username: true, email: true, avatar: true, role: true, createdAt: true },
    }),
  ]);

  res.json({
    success: true,
    data: {
      stats: {
        totalUsers,
        usersToday,
        usersThisMonth,
        totalAnime,
        totalEpisodes,
        totalViews: Number(totalViews._sum.views ?? 0n),
        watchTimeTodaySeconds: watchTimeToday._sum.duration ?? 0,
        activeToday,
        recentComments,
      },
      topAnime: topAnime.map(animeSummary),
      latestUsers,
    },
  });
});

// ---------------------------------------------------------------------------
// Content management: anime
// ---------------------------------------------------------------------------

const upsertAnimeSchema = z.object({
  title: z.string().min(1).max(300),
  titleEnglish: z.string().optional().nullable(),
  titleJapanese: z.string().optional().nullable(),
  synopsis: z.string().min(1),
  type: z.enum(["TV", "MOVIE", "OVA", "ONA", "SPECIAL"]),
  status: z.enum(["ONGOING", "COMPLETED", "UPCOMING", "CANCELLED"]),
  season: z.enum(["WINTER", "SPRING", "SUMMER", "FALL"]).optional().nullable(),
  year: z.coerce.number().int().min(1900).max(2100),
  poster: z.string().optional().nullable(),
  cover: z.string().optional().nullable(),
  genreIds: z.array(z.string()).optional(),
  studioId: z.string().optional().nullable(),
  isFeatured: z.boolean().optional(),
  isHidden: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  pinned: z.boolean().optional(),
  publishedAt: z.string().optional().nullable(),
  scheduledAt: z.string().optional().nullable(),
});

router.get("/anime", validate(paginationQuerySchema, "query"), async (req, res) => {
  const { page = 1, pageSize = 24 } = req.query as any;
  const [total, items] = await Promise.all([
    prisma.anime.count(),
    prisma.anime.findMany({
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        genres: { select: { genre: { select: { id: true, name: true, slug: true } } } },
        studio: { select: { id: true, name: true } },
        _count: { select: { episodes: true } },
      },
    }),
  ]);
  res.json({ success: true, data: items.map(animeSummary), meta: paginate(page, pageSize, total) });
});

router.post("/anime", validate(upsertAnimeSchema), async (req, res) => {
  const data = req.body;
  const { genreIds = [], ...rest } = data;

  const anime = await prisma.anime.create({
    data: {
      ...rest,
      slug: await uniqueSlug(rest.title),
      ratingCount: 0,
      genres: { create: genreIds.map((genreId: string) => ({ genreId })) },
    },
  });
  res.status(201).json({ success: true, data: { id: anime.id, slug: anime.slug } });
});

router.patch("/anime/:id", validate(upsertAnimeSchema.partial()), async (req, res) => {
  const { genreIds, ...rest } = req.body;
  await prisma.anime.update({
    where: { id: req.params.id },
    data: {
      ...rest,
      genres: genreIds
        ? {
            deleteMany: {},
            create: genreIds.map((genreId: string) => ({ genreId })),
          }
        : undefined,
    },
  });
  res.json({ success: true });
});

router.delete("/anime/:id", async (req, res) => {
  await prisma.anime.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

// ---------------------------------------------------------------------------
// Episodes
// ---------------------------------------------------------------------------

const episodeSchema = z.object({
  animeId: z.string().min(1),
  number: z.coerce.number().int().min(1),
  title: z.string().min(1),
  synopsis: z.string().optional().nullable(),
  thumbnail: z.string().optional().nullable(),
  duration: z.coerce.number().int().min(0).default(0),
  filler: z.boolean().optional(),
  recap: z.boolean().optional(),
  releasedAt: z.string().optional().nullable(),
  scheduledAt: z.string().optional().nullable(),
  published: z.boolean().optional(),
  servers: z
    .array(z.object({ name: z.string().min(1), url: z.string().optional().nullable() }))
    .optional(),
});

router.post("/episodes", validate(episodeSchema), async (req, res) => {
  const { servers = [], ...data } = req.body;
  const episode = await prisma.episode.create({
    data: {
      ...data,
      servers: { create: servers },
    },
  });
  res.status(201).json({ success: true, data: { id: episode.id } });
});

router.patch("/episodes/:id", validate(episodeSchema.partial()), async (req, res) => {
  const { servers, ...data } = req.body;
  await prisma.episode.update({
    where: { id: req.params.id },
    data: {
      ...data,
      servers: servers
        ? { deleteMany: {}, create: servers.map((s: { name: string; url?: string | null }) => ({ name: s.name, url: s.url })) }
        : undefined,
    },
  });
  res.json({ success: true });
});

router.delete("/episodes/:id", async (req, res) => {
  await prisma.episode.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

// ---------------------------------------------------------------------------
// Moderation
// ---------------------------------------------------------------------------

router.get("/moderation/comments", validate(paginationQuerySchema, "query"), async (req, res) => {
  const { page = 1, pageSize = 20 } = req.query as any;
  const [total, items] = await Promise.all([
    prisma.comment.count({ where: { hidden: false } }),
    prisma.comment.findMany({
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        user: { select: { id: true, username: true, avatar: true } },
        anime: { select: { id: true, slug: true, title: true } },
      },
    }),
  ]);
  res.json({ success: true, data: items, meta: paginate(page, pageSize, total) });
});

router.patch("/moderation/comments/:id", async (req, res) => {
  const { hidden } = z.object({ hidden: z.boolean() }).parse(req.body);
  await prisma.comment.update({ where: { id: req.params.id }, data: { hidden } });
  res.json({ success: true });
});

router.get("/moderation/reports", validate(paginationQuerySchema, "query"), async (_req, res) => {
  res.json({ success: true, data: [], meta: paginate(1, 20, 0) });
});

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

router.get("/users", validate(paginationQuerySchema, "query"), async (req, res) => {
  const { page = 1, pageSize = 20 } = req.query as any;
  const [total, items] = await Promise.all([
    prisma.user.count(),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        username: true,
        email: true,
        avatar: true,
        role: true,
        isBlocked: true,
        emailVerified: true,
        createdAt: true,
      },
    }),
  ]);
  res.json({ success: true, data: items, meta: paginate(page, pageSize, total) });
});

router.patch("/users/:id", async (req, res) => {
  const schema = z.object({
    role: z.enum(["USER", "EDITOR", "MODERATOR", "ADMIN"]).optional(),
    isBlocked: z.boolean().optional(),
  });
  const { role, isBlocked } = schema.parse(req.body);
  await prisma.user.update({
    where: { id: req.params.id },
    data: { role, isBlocked },
  });
  res.json({ success: true });
});

// ---------------------------------------------------------------------------
// Taxonomy helpers
// ---------------------------------------------------------------------------

router.get("/taxonomy", async (_req, res) => {
  const [genres, studios, characters, voiceActors, countries] = await Promise.all([
    prisma.genre.findMany({ orderBy: { name: "asc" } }),
    prisma.studio.findMany({ orderBy: { name: "asc" } }),
    prisma.character.count(),
    prisma.voiceActor.count(),
    prisma.anime.findMany({
      select: { countries: true },
    }),
  ]);
  const countrySet = new Set<string>();
  countries.forEach((a) => a.countries.forEach((c) => countrySet.add(c)));

  res.json({
    success: true,
    data: {
      genres,
      studios,
      characterCount: characters,
      voiceActorCount: voiceActors,
      countries: [...countrySet].sort(),
    },
  });
});

async function uniqueSlug(title: string): Promise<string> {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  const slug = base || "anime";
  const existing = await prisma.anime.findUnique({ where: { slug } });
  if (!existing) return slug;
  const suffix = Date.now().toString(36).slice(-4);
  return `${slug}-${suffix}`;
}

export default router;
