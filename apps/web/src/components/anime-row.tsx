"use client";

import Link from "next/link";
import { useRef } from "react";
import type { AnimeSummaryDto } from "@animeflix/shared";
import { AnimeCard } from "./anime-card";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function AnimeRow({
  title,
  items,
  href,
}: {
  title: string;
  items: AnimeSummaryDto[];
  href?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  if (!items.length) return null;

  return (
    <section className="group/row relative">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight sm:text-xl">
          {href ? <Link href={href} className="hover:text-accent">{title}</Link> : title}
        </h2>
        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover/row:opacity-100">
          <button
            onClick={() => scroll(-1)}
            className="rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-foreground"
            aria-label={`Scroll ${title} left`}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            onClick={() => scroll(1)}
            className="rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-foreground"
            aria-label={`Scroll ${title} right`}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={ref}
        className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto scroll-smooth px-4 pb-2 sm:-mx-6 sm:px-6"
      >
        {items.map((anime, i) => (
          <AnimeCard key={anime.id} anime={anime} index={i} />
        ))}
      </div>
    </section>
  );
}
