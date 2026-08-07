import type { Anime, Episode } from "@prisma/client";

export function animeSummary(a: Anime & {
  genres?: { genre: { id: string; name: string; slug: string } }[];
  studio?: { id: string; name: string } | null;
  _count?: { episodes?: number };
}) {
  return {
    id: a.id,
    slug: a.slug,
    title: a.title,
    titleEnglish: a.titleEnglish,
    titleJapanese: a.titleJapanese,
    poster: a.poster,
    cover: a.cover,
    type: a.type,
    status: a.status,
    year: a.year,
    rating: a.rating,
    ratingCount: a.ratingCount,
    views: Number(a.views),
    genres: (a.genres ?? []).map((g) => g.genre),
    studio: a.studio ?? null,
    episodeCount: a._count?.episodes ?? 0,
    isFeatured: a.isFeatured,
  };
}

export function episodeSummary(e: Episode) {
  return {
    id: e.id,
    number: e.number,
    title: e.title,
    thumbnail: e.thumbnail,
    duration: e.duration,
    releasedAt: e.releasedAt,
    animeId: e.animeId,
  };
}

export function paginate(page: number, pageSize: number, total: number) {
  return {
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
