import { Router } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { animeSummary, episodeSummary, paginate } from "../lib/serializers";
import { validate } from "../middleware/validate";
import { paginationQuerySchema, searchQuerySchema } from "@animeflix/shared";
import { HttpError } from "../middleware/error";
import { authenticate } from "../middleware/auth";

const router = Router();

const summaryInclude = {
  genres: { select: { genre: { select: { id: true, name: true, slug: true } } } },
  studio: { select: { id: true, name: true } },
  _count: { select: { episodes: true } },
} satisfies Prisma.AnimeInclude;

const whereVisible: Prisma.AnimeWhereInput = {
  isHidden: false,
  isArchived: false,
  OR: [{ scheduledAt: null }, { scheduledAt: { lte: new Date() } }],
};

// ---------------------------------------------------------------------------
// Home sections — single endpoint returning all curated rails
// ---------------------------------------------------------------------------

router.get("/home", async (_req, res) => {
  const [
    trending,
    recentlyUpdated,
    topRated,
    newReleases,
    mostPopular,
    genres,
    upcoming,
    topMovies,
    seasonal,
    featuredStudios,
  ] = await Promise.all([
    prisma.anime.findMany({
      where: whereVisible,
      orderBy: [{ trendingScore: "desc" }, { popularity: "desc" }],
      take: 20,
      include: summaryInclude,
    }),
    prisma.anime.findMany({
      where: { ...whereVisible, episodes: { some: { published: true } } },
      orderBy: { updatedAt: "desc" },
      take: 24,
      include: { ...summaryInclude, episodes: { where: { published: true }, orderBy: { number: "desc" }, take: 1 } },
    }),
    prisma.anime.findMany({
      where: whereVisible,
      orderBy: [{ rating: "desc" }, { ratingCount: "desc" }],
      take: 24,
      include: summaryInclude,
    }),
    prisma.anime.findMany({
      where: { ...whereVisible, year: new Date().getFullYear() },
      orderBy: { releaseDate: "desc" },
      take: 12,
      include: summaryInclude,
    }),
    prisma.anime.findMany({
      where: whereVisible,
      orderBy: { views: "desc" },
      take: 24,
      include: summaryInclude,
    }),
    prisma.genre.findMany({
      take: 20,
      orderBy: { name: "asc" },
      include: { _count: { select: { anime: true } } },
    }),
    prisma.anime.findMany({
      where: { ...whereVisible, status: "UPCOMING" },
      orderBy: { releaseDate: "asc" },
      take: 12,
      include: summaryInclude,
    }),
    prisma.anime.findMany({
      where: { ...whereVisible, type: "MOVIE" },
      orderBy: { rating: "desc" },
      take: 12,
      include: summaryInclude,
    }),
    prisma.anime.findMany({
      where: { ...whereVisible, season: currentSeason(), status: { in: ["ONGOING", "UPCOMING"] } },
      orderBy: [{ popularity: "desc" }],
      take: 20,
      include: summaryInclude,
    }),
    prisma.studio.findMany({
      orderBy: { anime: { _count: "desc" } },
      take: 8,
      include: { _count: { select: { anime: true } } },
    }),
  ]);

  res.json({
    success: true,
    data: {
      hero: [...trending]
        .sort((a, b) => Number(b.views) - Number(a.views))
        .slice(0, 6)
        .map(animeSummary),
      trending: trending.map(animeSummary),
      recentlyUpdated: recentlyUpdated.map(animeSummary),
      topRated: topRated.map(animeSummary),
      newReleases: newReleases.map(animeSummary),
      mostPopular: mostPopular.map(animeSummary),
      upcoming: upcoming.map(animeSummary),
      topMovies: topMovies.map(animeSummary),
      seasonal: seasonal.map(animeSummary),
      genres: genres.map((g) => ({ id: g.id, name: g.name, slug: g.slug, count: g._count.anime })),
      studios: featuredStudios.map((s) => ({ id: s.id, name: s.name, slug: s.slug, count: s._count.anime })),
    },
  });
});

function currentSeason(): "WINTER" | "SPRING" | "SUMMER" | "FALL" {
  const m = new Date().getMonth();
  if (m <= 1) return "WINTER";
  if (m <= 4) return "SPRING";
  if (m <= 7) return "SUMMER";
  return "FALL";
}

// ---------------------------------------------------------------------------
// Search / browse
// ---------------------------------------------------------------------------

router.get("/search", validate(searchQuerySchema, "query"), async (req, res) => {
  const { q, genre, studio, type, status, year, season, sort, minRating, page = 1, pageSize = 24 } = req.query as any;

  const where: Prisma.AnimeWhereInput = { ...whereVisible };

  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { titleEnglish: { contains: q, mode: "insensitive" } },
      { titleJapanese: { contains: q, mode: "insensitive" } },
      { synopsis: { contains: q, mode: "insensitive" } },
    ];
  }
  if (genre) {
    where.genres = { some: { genre: { slug: genre } } };
  }
  if (studio) {
    where.studio = { slug: studio };
  }
  if (type) where.type = type;
  if (status) where.status = status;
  if (year) where.year = year;
  if (season) where.season = season;
  if (minRating) where.rating = { gte: minRating };

  const orderBy: Prisma.AnimeOrderByWithRelationInput[] =
    sort === "latest" ? [{ year: "desc" }, { releaseDate: "desc" }]
    : sort === "rating" ? [{ rating: "desc" }, { ratingCount: "desc" }]
    : sort === "alphabetical" ? [{ title: "asc" }]
    : sort === "views" ? [{ views: "desc" }]
    : sort === "trending" ? [{ trendingScore: "desc" }]
    : [{ popularity: "desc" }];

  const [total, items] = await Promise.all([
    prisma.anime.count({ where }),
    prisma.anime.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: summaryInclude,
    }),
  ]);

  res.json({
    success: true,
    data: items.map(animeSummary),
    meta: paginate(page, pageSize, total),
  });
});

// ---------------------------------------------------------------------------
// List all (paginated)
// ---------------------------------------------------------------------------

router.get("/", validate(paginationQuerySchema, "query"), async (req, res) => {
  const { page = 1, pageSize = 24 } = req.query as any;
  const [total, items] = await Promise.all([
    prisma.anime.count({ where: whereVisible }),
    prisma.anime.findMany({
      where: whereVisible,
      orderBy: { popularity: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: summaryInclude,
    }),
  ]);
  res.json({
    success: true,
    data: items.map(animeSummary),
    meta: paginate(page, pageSize, total),
  });
});

// ---------------------------------------------------------------------------
// Detail + streaming sources
// ---------------------------------------------------------------------------

router.get("/:slug", async (req, res) => {
  const anime = await prisma.anime.findUnique({
    where: { slug: req.params.slug },
    include: {
      genres: { select: { genre: { select: { id: true, name: true, slug: true } } } },
      studio: true,
      episodes: {
        where: { published: true },
        orderBy: { number: "asc" },
      },
      characters: {
        orderBy: { sortOrder: "asc" },
        include: {
          character: true,
          voiceActors: { include: { voiceActor: true } },
        },
      },
      recommendations: {
        where: { toAnime: { is: whereVisible } },
        take: 8,
        include: { toAnime: { include: summaryInclude } },
      },
      _count: { select: { episodes: true } },
    },
  });

  if (!anime || anime.isHidden || anime.isArchived) {
    throw new HttpError(404, "Anime not found");
  }

  await prisma.anime.update({
    where: { id: anime.id },
    data: { views: { increment: 1n } },
  });

  const countries = anime.countries ?? [];
  const languages = anime.languages ?? [];
  const tags = anime.tags ?? [];

  res.json({
    success: true,
    data: {
      ...animeSummary(anime),
      synopsis: anime.synopsis,
      trailerUrl: anime.trailerUrl,
      releaseDate: anime.releaseDate,
      durationPerEpisode: anime.durationPerEpisode,
      source: anime.source,
      director: anime.director,
      countries,
      languages,
      tags,
      episodes: anime.episodes.map(episodeSummary),
      characters: anime.characters.map((ac) => ({
        id: ac.character.id,
        name: ac.character.name,
        image: ac.character.image,
        role: ac.role,
        voiceActors: ac.voiceActors.map((v) => ({
          id: v.voiceActor.id,
          name: v.voiceActor.name,
          image: v.voiceActor.image,
          language: v.voiceActor.language,
        })),
      })),
      recommendations: anime.recommendations.map((r) => animeSummary(r.toAnime)),
    },
  });
});

// ---------------------------------------------------------------------------
// Episode detail + streaming sources
// ---------------------------------------------------------------------------

router.get("/:slug/episodes/:number", async (req, res) => {
  const episode = await prisma.episode.findFirst({
    where: {
      anime: { slug: req.params.slug },
      number: Number(req.params.number),
      published: true,
    },
    include: {
      anime: { include: summaryInclude },
      servers: { where: { isActive: true }, orderBy: { priority: "asc" } },
      subtitles: true,
    },
  });

  if (!episode) throw new HttpError(404, "Episode not found");

  const prev = await prisma.episode.findFirst({
    where: { animeId: episode.animeId, number: episode.number - 1, published: true },
    select: { number: true },
  });
  const next = await prisma.episode.findFirst({
    where: { animeId: episode.animeId, number: episode.number + 1, published: true },
    select: { number: true },
  });

  res.json({
    success: true,
    data: {
      ...episodeSummary(episode),
      anime: animeSummary(episode.anime),
      prev: prev?.number ?? null,
      next: next?.number ?? null,
      servers: episode.servers.map((s) => ({ id: s.id, name: s.name, url: s.url })),
      subtitles: episode.subtitles.map((s) => ({ language: s.language, url: s.url, format: s.format, isDefault: s.isDefault })),
    },
  });
});

// ---------------------------------------------------------------------------
// Continue watching (authenticated)
// ---------------------------------------------------------------------------

router.get("/me/continue-watching", authenticate, async (req, res) => {
  const items = await prisma.watchHistory.findMany({
    where: { userId: req.user!.id },
    orderBy: { updatedAt: "desc" },
    take: 20,
    include: {
      anime: { select: { id: true, slug: true, title: true, poster: true } },
      episode: { select: { number: true, title: true, duration: true } },
    },
  });

  res.json({
    success: true,
    data: items.map((h) => ({
      animeId: h.animeId,
      episodeId: h.episodeId,
      animeTitle: h.anime.title,
      animeSlug: h.anime.slug,
      poster: h.anime.poster,
      episodeNumber: h.episode.number,
      position: h.position,
      duration: h.episode.duration || h.duration,
      updatedAt: h.updatedAt,
    })),
  });
});

export default router;
