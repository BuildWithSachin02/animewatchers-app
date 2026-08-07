import Link from "next/link";
import type { AnimeDetailDto } from "@animeflix/shared";
import { Play, Clock } from "lucide-react";

export function EpisodeList({ anime }: { anime: AnimeDetailDto }) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {anime.episodes.map((ep) => (
        <Link
          key={ep.id}
          href={`/watch/${anime.slug}/${ep.number}`}
          className="group flex items-center gap-3 rounded-lg border border-line bg-surface p-3 transition-colors hover:border-accent/50"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent/10 text-accent">
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium group-hover:text-accent">
              Episode {ep.number}
            </span>
            <span className="block truncate text-xs text-muted-2">{ep.title}</span>
          </span>
          {ep.duration > 0 && (
            <span className="flex shrink-0 items-center gap-1 text-xs text-muted-2">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {Math.round(ep.duration / 60)}m
            </span>
          )}
        </Link>
      ))}
    </div>
  );
}
