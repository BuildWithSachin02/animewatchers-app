"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-store";
import { getContinueWatching } from "@/lib/api";
import { Play } from "lucide-react";

export function ContinueWatching() {
  const user = useAuth((s) => s.user);

  const { data, isLoading } = useQuery({
    queryKey: ["continue-watching"],
    queryFn: async () => {
      const token = useAuth.getState().accessToken;
      if (!token) return [];
      return getContinueWatching(token);
    },
    enabled: !!user,
    staleTime: 60_000,
  });

  if (!user || isLoading || !data?.length) return null;

  const pct = (item: (typeof data)[0]) =>
    item.duration > 0 ? Math.min(100, (item.position / item.duration) * 100) : 0;

  return (
    <section aria-label="Continue watching">
      <h2 className="mb-3 text-lg font-semibold tracking-tight sm:text-xl">Continue Watching</h2>
      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto scroll-smooth px-4 pb-2 sm:-mx-6 sm:px-6">
        {data.map((item) => (
          <Link
            key={item.episodeId}
            href={`/watch/${item.animeSlug}/${item.episodeNumber}`}
            className="group relative block w-56 shrink-0 overflow-hidden rounded-lg border border-line bg-surface transition-colors hover:border-accent/50"
          >
            <div className="relative aspect-video">
              <span className="flex aspect-video w-full items-center justify-center bg-surface-2">
                <Play className="h-8 w-8 text-muted" aria-hidden="true" />
              </span>
              <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/30">
                <Play className="h-8 w-8 text-white opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
              </div>
              <div className="absolute bottom-0 inset-x-0 h-1 bg-surface-2">
                <div
                  className="h-full bg-accent transition-all"
                  style={{ width: `${pct(item)}%` }}
                />
              </div>
            </div>
            <div className="p-3">
              <p className="line-clamp-1 text-sm font-medium">{item.animeTitle}</p>
              <p className="mt-0.5 text-xs text-muted-2">
                Episode {item.episodeNumber} ·{" "}
                {Math.floor((item.position || 0) / 60)}m watched
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
