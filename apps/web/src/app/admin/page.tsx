"use client";

import { useQuery } from "@tanstack/react-query";
import { clientFetch } from "@/lib/client-api";
import { AnimeCard } from "@/components/anime-card";
import type { AnimeSummaryDto } from "@animeflix/shared";
import {
  Users,
  Film,
  Eye,
  TrendingUp,
} from "lucide-react";

interface AnalyticsData {
  stats: {
    totalUsers: number;
    usersToday: number;
    usersThisMonth: number;
    totalAnime: number;
    totalEpisodes: number;
    totalViews: number;
    watchTimeTodaySeconds: number;
    activeToday: number;
    recentComments: number;
  };
  topAnime: AnimeSummaryDto[];
  latestUsers: {
    id: string;
    username: string;
    email: string;
    avatar: string | null;
    role: string;
    createdAt: string;
  }[];
}

function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export default function AdminHome() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-analytics"],
    queryFn: () => clientFetch<AnalyticsData>("/admin/analytics"),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-surface-2" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-surface-2" />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-xl border border-line bg-surface p-10 text-center text-sm text-muted">
        Could not load analytics. Check that the API is running and you have staff access.
      </div>
    );
  }

  const s = data.stats;
  const cards = [
    { label: "Total Users", value: fmt(s.totalUsers), icon: Users, sub: `+${s.usersToday} today` },
    { label: "Total Views", value: fmt(s.totalViews), icon: Eye, sub: "all time" },
    { label: "Anime Titles", value: fmt(s.totalAnime), icon: Film, sub: `${s.totalEpisodes} episodes` },
    { label: "Active Today", value: fmt(s.activeToday), icon: TrendingUp, sub: `${s.recentComments} comments` },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-2">
          Watch time today: {Math.round(s.watchTimeTodaySeconds / 3600)}h
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-line bg-surface p-5">
            <div className="flex items-center gap-2 text-muted">
              <c.icon className="h-4 w-4 text-accent" aria-hidden="true" />
              <span className="text-xs font-medium uppercase tracking-wide">{c.label}</span>
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums">{c.value}</p>
            <p className="mt-1 text-xs text-muted-2">{c.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-label="Top anime">
          <h2 className="mb-4 text-lg font-semibold tracking-tight">Most Viewed Anime</h2>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
            {data.topAnime.map((a) => (
              <AnimeCard key={a.id} anime={a} />
            ))}
          </div>
        </section>

        <section aria-label="Latest users">
          <h2 className="mb-4 text-lg font-semibold tracking-tight">Latest Users</h2>
          <div className="rounded-xl border border-line bg-surface">
            {data.latestUsers.map((u, i) => (
              <div
                key={u.id}
                className={`flex items-center gap-3 px-4 py-3 ${i > 0 ? "border-t border-line" : ""}`}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/20 text-xs font-semibold text-accent">
                  {u.username.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{u.username}</p>
                  <p className="truncate text-xs text-muted-2">{u.email}</p>
                </div>
                <span className="ml-auto rounded bg-surface-2 px-2 py-0.5 text-xs text-muted">
                  {u.role}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
