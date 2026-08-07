import { z } from "zod";

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const AnimeType = z.enum(["TV", "MOVIE", "OVA", "ONA", "SPECIAL"]);
export type AnimeType = z.infer<typeof AnimeType>;

export const AnimeStatus = z.enum([
  "ONGOING",
  "COMPLETED",
  "UPCOMING",
  "CANCELLED",
]);
export type AnimeStatus = z.infer<typeof AnimeStatus>;

export const UserRole = z.enum(["USER", "EDITOR", "MODERATOR", "ADMIN"]);
export type UserRole = z.infer<typeof UserRole>;

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export const registerSchema = z.object({
  email: z.string().email().max(254),
  username: z
    .string()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9_]+$/, "Only letters, numbers and underscores"),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  identifier: z.string().min(1).max(254),
  password: z.string().min(1),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

// ---------------------------------------------------------------------------
// API envelope
// ---------------------------------------------------------------------------

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  meta?: PaginationMeta;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(24),
});

export const searchQuerySchema = z.object({
  q: z.string().optional(),
  genre: z.string().optional(),
  studio: z.string().optional(),
  type: AnimeType.optional(),
  status: AnimeStatus.optional(),
  year: z.coerce.number().int().min(1900).max(2100).optional(),
  season: z.enum(["WINTER", "SPRING", "SUMMER", "FALL"]).optional(),
  sort: z
    .enum(["latest", "popularity", "rating", "alphabetical", "views", "trending"])
    .default("popularity"),
  minRating: z.coerce.number().min(0).max(10).optional(),
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;

// ---------------------------------------------------------------------------
// Domain entities (DTO shapes returned by the API)
// ---------------------------------------------------------------------------

export interface GenreDto {
  id: string;
  name: string;
  slug: string;
}

export interface StudioDto {
  id: string;
  name: string;
}

export interface AnimeSummaryDto {
  id: string;
  slug: string;
  title: string;
  titleEnglish?: string | null;
  titleJapanese?: string | null;
  poster: string | null;
  cover: string | null;
  type: AnimeType;
  status: AnimeStatus;
  year: number;
  rating: number;
  ratingCount: number;
  views: number;
  genres: GenreDto[];
  studio: StudioDto | null;
  episodeCount: number;
  isFeatured: boolean;
}

export interface EpisodeSummaryDto {
  id: string;
  number: number;
  title: string;
  thumbnail: string | null;
  duration: number;
  releasedAt: string;
  animeId: string;
}

export interface AnimeDetailDto extends AnimeSummaryDto {
  synopsis: string;
  trailerUrl?: string | null;
  releaseDate: string | null;
  durationPerEpisode: number;
  source: string | null;
  director: string | null;
  countries: string[];
  languages: string[];
  episodes: EpisodeSummaryDto[];
  characters: CharacterDto[];
  tags: string[];
  recommendations: AnimeSummaryDto[];
}

export interface CharacterDto {
  id: string;
  name: string;
  image: string | null;
  role: string;
  voiceActors: VoiceActorDto[];
}

export interface VoiceActorDto {
  id: string;
  name: string;
  image: string | null;
  language: string;
}

export interface WatchHistoryEntryDto {
  animeId: string;
  episodeId: string;
  animeTitle: string;
  animeSlug: string;
  episodeNumber: number;
  position: number; // seconds
  duration: number; // seconds
  poster: string | null;
  updatedAt: string;
}
