"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import type { AnimeSummaryDto } from "@animeflix/shared";
import { Play, Star, Info } from "lucide-react";

export function HeroBanner({ hero }: { hero: AnimeSummaryDto[] }) {
  if (!hero.length) return null;
  const [featured] = hero;

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.12, delayChildren: 0.1 },
    },
  };
  const item = {
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" as const } },
  };

  return (
    <section
      className="relative -mt-16 flex min-h-[70vh] items-end overflow-hidden bg-cover bg-center"
      style={{ backgroundImage: featured.cover ? `url(${featured.cover})` : undefined }}
      aria-label="Featured anime"
    >
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/30" />
      <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-background/20 to-transparent" />

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-14 pt-32 sm:px-6"
      >
        <motion.div variants={item} className="max-w-xl">
          <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-accent">
            <span>Trending now</span>
          </div>
          <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
            {featured.title}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
            <span className="flex items-center gap-1 text-amber-400">
              <Star className="h-4 w-4 fill-current" aria-hidden="true" />
              {featured.rating > 0 ? featured.rating.toFixed(1) : "New"}
            </span>
            {featured.year && <span>{featured.year}</span>}
            <span>{featured.type}</span>
            {featured.genres.slice(0, 3).map((g) => (
              <span key={g.id} className="text-muted-2">
                {g.name}
              </span>
            ))}
          </div>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
            {featured.studio?.name}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href={`/anime/${featured.slug}`}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent/90"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              {featured.episodeCount > 0 ? "Watch now" : "Details"}
            </Link>
            <Link
              href={`/anime/${featured.slug}`}
              className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface/60 px-5 py-2.5 text-sm font-medium backdrop-blur transition-colors hover:border-accent/50 hover:text-foreground"
            >
              <Info className="h-4 w-4" aria-hidden="true" />
              More info
            </Link>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
