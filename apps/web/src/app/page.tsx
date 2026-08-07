import Link from "next/link";
import { Suspense } from "react";
import { getHome } from "@/lib/api";
import { HeroBanner } from "@/components/hero-banner";
import { AnimeRow } from "@/components/anime-row";
import { ContinueWatching } from "@/components/continue-watching";

export const revalidate = 300;

export default async function HomePage() {
  const home = await getHome();

  return (
    <>
      <HeroBanner hero={home.hero} />

      <div className="mx-auto max-w-7xl space-y-10 px-4 pb-20 pt-6 sm:px-6">
        <Suspense fallback={null}>
          <ContinueWatching />
        </Suspense>

        <AnimeRow title="Trending Anime" items={home.trending} href="/browse?sort=trending" />
        <AnimeRow title="Recently Updated" items={home.recentlyUpdated} href="/browse?sort=latest" />
        <AnimeRow title="Top Rated" items={home.topRated} href="/browse?sort=rating" />
        <AnimeRow title="Most Popular" items={home.mostPopular} href="/browse?sort=popularity" />
        <AnimeRow title="Seasonal Anime" items={home.seasonal} href="/browse?season=SUMMER" />
        <AnimeRow title="New Releases" items={home.newReleases} href="/browse?sort=latest" />
        <AnimeRow title="Top Movies" items={home.topMovies} href="/movies" />
        <AnimeRow title="Upcoming Anime" items={home.upcoming} href="/browse?status=UPCOMING" />

        <section aria-label="Genres">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight sm:text-xl">Browse by Genre</h2>
            <Link href="/genres" className="text-sm text-muted hover:text-accent">
              View all
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {home.genres.map((g) => (
              <Link
                key={g.id}
                href={`/browse?genre=${g.slug}`}
                className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-muted transition-colors hover:border-accent/50 hover:text-foreground"
              >
                {g.name}
                <span className="ml-1.5 text-xs text-muted-2">{g.count}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
