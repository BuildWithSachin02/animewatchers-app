import type {
  AnimeDetailDto,
  AnimeSummaryDto,
  ApiResponse,
  PaginationMeta,
  WatchHistoryEntryDto,
} from "@animeflix/shared";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export const apiUrl = `${API_URL}/api/v1`;

export function mediaUrl(path: string | null | undefined) {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${API_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { cache?: RequestCache; next?: NextFetchRequestConfig } = {}
): Promise<T> {
  const res = await fetch(`${apiUrl}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
    next: options.next ?? { revalidate: 300 },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as ApiResponse<unknown>;
      if (body.error) message = body.error;
    } catch {
      // ignore
    }
    throw new Error(message);
  }

  const body = (await res.json()) as ApiResponse<T>;
  if (!body.success) throw new Error(body.error ?? "Request failed");
  return body.data as T;
}

export interface HomeData {
  hero: AnimeSummaryDto[];
  trending: AnimeSummaryDto[];
  recentlyUpdated: AnimeSummaryDto[];
  topRated: AnimeSummaryDto[];
  newReleases: AnimeSummaryDto[];
  mostPopular: AnimeSummaryDto[];
  upcoming: AnimeSummaryDto[];
  topMovies: AnimeSummaryDto[];
  seasonal: AnimeSummaryDto[];
  genres: { id: string; name: string; slug: string; count: number }[];
  studios: { id: string; name: string; slug: string; count: number }[];
}

export const getHome = () => apiFetch<HomeData>("/anime/home");

export const getAnime = (slug: string) => apiFetch<AnimeDetailDto>(`/anime/${slug}`);

export const getEpisode = (slug: string, number: number) =>
  apiFetch<EpisodeDetailDto>(`/anime/${slug}/episodes/${number}`);

export const searchAnime = (
  params: Record<string, string | number | undefined>
): Promise<{ data: AnimeSummaryDto[]; meta: PaginationMeta }> => {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") qs.set(k, String(v));
  }
  return apiFetch(`/anime/search?${qs.toString()}`, { cache: "no-store" });
};

export const getContinueWatching = (token: string) =>
  apiFetch<WatchHistoryEntryDto[]>("/anime/me/continue-watching", {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

export interface EpisodeDetailDto {
  id: string;
  number: number;
  title: string;
  thumbnail: string | null;
  duration: number;
  releasedAt: string;
  animeId: string;
  anime: AnimeSummaryDto;
  prev: number | null;
  next: number | null;
  servers: { id: string; name: string; url: string | null }[];
  subtitles: { language: string; url: string; format: string; isDefault: boolean }[];
}

export interface CommentDto {
  id: string;
  animeId: string;
  userId: string;
  parentId: string | null;
  body: string;
  isSpoiler: boolean;
  likes: number;
  dislikes: number;
  replyCount: number;
  createdAt: string;
  user: { id: string; username: string; avatar: string | null };
  replies?: CommentDto[];
}

export const getComments = (animeId: string) =>
  apiFetch<{ data: CommentDto[]; meta: PaginationMeta }>(`/comments/${animeId}`, {
    cache: "no-store",
  });
