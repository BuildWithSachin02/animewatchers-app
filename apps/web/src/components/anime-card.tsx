import Link from "next/link";
import type { AnimeSummaryDto } from "@animeflix/shared";
import { mediaUrl } from "@/lib/api";
import { Star } from "lucide-react";

export function Poster({ poster, title }: { poster: string | null; title: string }) {
  if (!poster) {
    return (
      <div className="flex aspect-[2/3] w-full items-center justify-center bg-surface-2">
        <span className="px-4 text-center text-xs text-muted-2">{title}</span>
      </div>
    );
  }
   
  const src = mediaUrl(poster) ?? undefined;
  return (
    <img
      src={src}
      alt={`${title} poster`}
      loading="lazy"
      className="h-full w-full object-cover"
    />
  );
}

export function AnimeCard({ anime, index = 0 }: { anime: AnimeSummaryDto; index?: number }) {
  return (
    <Link
      href={`/anime/${anime.slug}`}
      className="group block w-36 shrink-0 sm:w-44"
      style={{ animationDelay: `${index * 40}ms` }}
    >
      <div className="relative overflow-hidden rounded-lg border border-line bg-surface transition-colors group-hover:border-accent/50">
        <div className="aspect-[2/3]">
          <Poster poster={anime.poster} title={anime.title} />
        </div>

        <div className="absolute left-1.5 top-1.5 flex gap-1">
          <span className="rounded bg-background/80 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide backdrop-blur">
            {anime.type}
          </span>
          {anime.status === "UPCOMING" && (
            <span className="rounded bg-accent/90 px-1.5 py-0.5 text-[10px] font-medium text-white">
              Soon
            </span>
          )}
        </div>

        <div className="absolute bottom-0 inset-x-0 flex items-center justify-between bg-gradient-to-t from-black/90 to-transparent p-1.5 pt-6">
          <span className="flex items-center gap-1 text-[11px] font-medium text-amber-400">
            <Star className="h-3 w-3 fill-current" aria-hidden="true" />
            {anime.rating > 0 ? anime.rating.toFixed(1) : "—"}
          </span>
          {anime.episodeCount > 0 && (
            <span className="text-[11px] text-white/80">
              {anime.episodeCount} ep
            </span>
          )}
        </div>
      </div>

      <h3 className="mt-2 line-clamp-2 text-sm font-medium leading-snug text-foreground group-hover:text-accent">
        {anime.title}
      </h3>
      <p className="mt-0.5 text-xs text-muted-2">
        {anime.studio?.name ?? "—"}
        {anime.year ? ` · ${anime.year}` : ""}
      </p>
    </Link>
  );
}
