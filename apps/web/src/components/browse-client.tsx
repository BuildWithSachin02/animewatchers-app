"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { searchAnime } from "@/lib/api";
import { AnimeCard } from "@/components/anime-card";
import { Search, SlidersHorizontal } from "lucide-react";

const SORTS = [
  { value: "popularity", label: "Popularity" },
  { value: "latest", label: "Latest" },
  { value: "rating", label: "Rating" },
  { value: "alphabetical", label: "Alphabetical" },
  { value: "views", label: "Views" },
  { value: "trending", label: "Trending" },
];

const TYPES = ["TV", "MOVIE", "OVA", "ONA", "SPECIAL"];
const STATUSES = ["ONGOING", "COMPLETED", "UPCOMING", "CANCELLED"];

export default function BrowseClient({
  initialGenre,
  initialType,
}: {
  initialGenre?: string;
  initialType?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [genre, setGenre] = useState(initialGenre ?? searchParams.get("genre") ?? "");
  const [type, setType] = useState(initialType ?? searchParams.get("type") ?? "");
  const [status, setStatus] = useState(searchParams.get("status") ?? "");
  const [sort, setSort] = useState(searchParams.get("sort") ?? "popularity");
  const [year, setYear] = useState(searchParams.get("year") ?? "");
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const params: Record<string, string | number> = { sort, page };
  if (q.trim()) params.q = q.trim();
  if (genre) params.genre = genre;
  if (type) params.type = type;
  if (status) params.status = status;
  if (year) params.year = Number(year);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["browse", params],
    queryFn: () => searchAnime(params),
  });

  useEffect(() => {
    const sp = new URLSearchParams(searchParams.toString());
    if (q.trim()) sp.set("q", q.trim()); else sp.delete("q");
    if (genre) sp.set("genre", genre); else sp.delete("genre");
    if (type) sp.set("type", type); else sp.delete("type");
    if (status) sp.set("status", status); else sp.delete("status");
    if (year) sp.set("year", year); else sp.delete("year");
    sp.set("sort", sort);
    const qs = sp.toString();
    router.replace(qs ? `/?${qs}` : "/", { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, genre, type, status, year, sort]);

  const activeFilters = [genre, type, status, year].filter(Boolean).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        {q.trim() ? `Results for "${q.trim()}"` : "Browse Anime"}
      </h1>

      {/* Search bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
        }}
        className="mt-5"
        role="search"
      >
        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-2" aria-hidden="true" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder="Search by title, Japanese name, genre, studio..."
            className="h-12 w-full rounded-xl border border-line bg-surface pl-11 pr-4 text-sm placeholder:text-muted-2 focus:border-accent focus:outline-none"
          />
        </div>
      </form>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-muted hover:text-foreground"
          aria-expanded={showFilters}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          Filters
          {activeFilters > 0 && (
            <span className="rounded-full bg-accent px-1.5 text-xs text-white">{activeFilters}</span>
          )}
        </button>

        <div className="ml-auto flex items-center gap-2">
          <label htmlFor="sort" className="text-sm text-muted-2">Sort</label>
          <select
            id="sort"
            value={sort}
            onChange={(e) => { setSort(e.target.value); setPage(1); }}
            className="h-9 rounded-lg border border-line bg-surface px-3 text-sm focus:border-accent focus:outline-none"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
      </div>

      {showFilters && (
        <div className="mt-4 rounded-xl border border-line bg-surface p-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="filter-genre" className="mb-1 block text-xs font-medium text-muted-2">Genre</label>
              <input
                id="filter-genre"
                value={genre}
                onChange={(e) => { setGenre(e.target.value); setPage(1); }}
                placeholder="e.g. action"
                className="h-9 w-full rounded-lg border border-line bg-background px-3 text-sm focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="filter-type" className="mb-1 block text-xs font-medium text-muted-2">Type</label>
              <select
                id="filter-type"
                value={type}
                onChange={(e) => { setType(e.target.value); setPage(1); }}
                className="h-9 w-full rounded-lg border border-line bg-background px-3 text-sm focus:border-accent focus:outline-none"
              >
                <option value="">Any</option>
                {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="filter-status" className="mb-1 block text-xs font-medium text-muted-2">Status</label>
              <select
                id="filter-status"
                value={status}
                onChange={(e) => { setStatus(e.target.value); setPage(1); }}
                className="h-9 w-full rounded-lg border border-line bg-background px-3 text-sm focus:border-accent focus:outline-none"
              >
                <option value="">Any</option>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="filter-year" className="mb-1 block text-xs font-medium text-muted-2">Year</label>
              <input
                id="filter-year"
                type="number"
                min={1950}
                max={2100}
                value={year}
                onChange={(e) => { setYear(e.target.value); setPage(1); }}
                placeholder="2024"
                className="h-9 w-full rounded-lg border border-line bg-background px-3 text-sm focus:border-accent focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      <div className="mt-8">
        {isLoading && (
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] animate-pulse rounded-lg bg-surface-2" />
            ))}
          </div>
        )}

        {!isLoading && data?.data.length === 0 && (
          <div className="rounded-xl border border-line bg-surface p-10 text-center">
            <p className="text-muted">No anime found. Try different filters.</p>
          </div>
        )}

        {data && (
          <div className="flex flex-wrap gap-x-4 gap-y-6">
            {data.data.map((anime, i) => (
              <AnimeCard key={anime.id} anime={anime} index={i} />
            ))}
          </div>
        )}
      </div>

      {data && data.meta.totalPages > 1 && (
        <div className="mt-10 flex items-center justify-center gap-2">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page <= 1}
            className="rounded-lg border border-line bg-surface px-4 py-2 text-sm text-muted transition-colors hover:text-foreground disabled:opacity-40"
          >
            Previous
          </button>
          <span className="px-3 text-sm text-muted">
            {page} / {data.meta.totalPages}
          </span>
          <button
            onClick={() => setPage(Math.min(data.meta.totalPages, page + 1))}
            disabled={page >= data.meta.totalPages}
            className="rounded-lg border border-line bg-surface px-4 py-2 text-sm text-muted transition-colors hover:text-foreground disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {isFetching && page === 1 && (
        <p className="mt-4 text-center text-xs text-muted-2">Updating...</p>
      )}
    </div>
  );
}
