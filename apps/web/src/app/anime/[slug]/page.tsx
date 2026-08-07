import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getAnime, mediaUrl } from "@/lib/api";
import { AnimeCard } from "@/components/anime-card";
import { EpisodeList } from "@/components/episode-list";
import { RatingWidget } from "@/components/rating-widget";
import { Comments } from "@/components/comments";
import { Star, Play, Calendar, Clock, Building2, Languages, Globe } from "lucide-react";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const anime = await getAnime(slug);
    return {
      title: anime.title,
      description: anime.synopsis?.slice(0, 160),
      openGraph: {
          title: `${anime.title} — Watch online`,
          description: anime.synopsis?.slice(0, 160),
          images: anime.poster ? [{ url: mediaUrl(anime.poster) ?? anime.poster }] : undefined,
          type: "video.tv_show",
        },
    };
  } catch {
    return { title: "Not found" };
  }
}

export default async function AnimePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let anime;
  try {
    anime = await getAnime(slug);
  } catch {
    notFound();
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TVSeries",
    name: anime.title,
    alternateName: [anime.titleEnglish, anime.titleJapanese].filter(Boolean),
    description: anime.synopsis?.slice(0, 300),
    image: mediaUrl(anime.poster) ?? undefined,
    genre: anime.genres.map((g) => g.name),
    datePublished: anime.releaseDate ?? undefined,
    productionCompany: anime.studio?.name,
    aggregateRating:
      anime.ratingCount > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: anime.rating.toFixed(1),
            ratingCount: anime.ratingCount,
          }
        : undefined,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted-2">
        <ol className="flex items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-foreground">Home</Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="line-clamp-1 text-muted">{anime.title}</li>
        </ol>
      </nav>

      {/* Header */}
      <div className="grid gap-8 md:grid-cols-[280px_1fr]">
        <div className="mx-auto w-full max-w-[280px] md:mx-0">
          <div className="relative overflow-hidden rounded-xl border border-line bg-surface">
            <div className="aspect-[2/3]">
              {anime.poster ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mediaUrl(anime.poster) ?? undefined} alt={`${anime.title} poster`} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center p-6 text-center text-sm text-muted-2">
                  {anime.title}
                </div>
              )}
            </div>
          </div>
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">{anime.title}</h1>
          {anime.titleJapanese && (
            <p className="mt-1 text-sm text-muted-2">{anime.titleJapanese}</p>
          )}
          {anime.titleEnglish && anime.titleEnglish !== anime.title && (
            <p className="mt-1 text-sm text-muted-2">{anime.titleEnglish}</p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <span className="flex items-center gap-1.5 text-amber-400">
              <Star className="h-4 w-4 fill-current" aria-hidden="true" />
              <span className="font-semibold">{anime.rating > 0 ? anime.rating.toFixed(1) : "—"}</span>
              <span className="text-muted-2">({anime.ratingCount.toLocaleString()} votes)</span>
            </span>
            <span className="text-muted">{anime.type}</span>
            <span className="rounded bg-surface-2 px-2 py-0.5 text-xs">{anime.status}</span>
            <span className="text-muted">{anime.year}</span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {anime.genres.map((g) => (
              <Link
                key={g.id}
                href={`/browse?genre=${g.slug}`}
                className="rounded-md border border-line bg-surface px-2.5 py-1 text-xs text-muted transition-colors hover:border-accent/50 hover:text-foreground"
              >
                {g.name}
              </Link>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
            {anime.studio && (
              <span className="flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-muted-2" aria-hidden="true" />
                {anime.studio.name}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-muted-2" aria-hidden="true" />
              {anime.releaseDate ? new Date(anime.releaseDate).getFullYear() : anime.year}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-muted-2" aria-hidden="true" />
              ~{anime.durationPerEpisode} min/ep
            </span>
            {anime.languages.length > 0 && (
              <span className="flex items-center gap-1.5">
                <Languages className="h-4 w-4 text-muted-2" aria-hidden="true" />
                {anime.languages.join(", ")}
              </span>
            )}
            {anime.countries.length > 0 && (
              <span className="flex items-center gap-1.5">
                <Globe className="h-4 w-4 text-muted-2" aria-hidden="true" />
                {anime.countries.join(", ")}
              </span>
            )}
          </div>

          <p className="mt-6 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">
            {anime.synopsis}
          </p>

          <div className="mt-6 flex items-center gap-3">
            <Link
              href={
                anime.episodes.length
                  ? `/watch/${anime.slug}/${anime.episodes[0].number}`
                  : `/anime/${anime.slug}`
              }
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent/90"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              {anime.episodes.length ? `Watch Episode 1` : "No episodes yet"}
            </Link>
            <RatingWidget animeId={anime.id} />
          </div>
        </div>
      </div>

      {/* Episodes */}
      {anime.episodes.length > 0 && (
        <section className="mt-12" aria-label="Episodes">
          <h2 className="mb-4 text-xl font-semibold tracking-tight">
            Episodes <span className="text-sm font-normal text-muted-2">({anime.episodes.length})</span>
          </h2>
          <EpisodeList anime={anime} />
        </section>
      )}

      {/* Characters */}
      {anime.characters.length > 0 && (
        <section className="mt-12" aria-label="Characters">
          <h2 className="mb-4 text-xl font-semibold tracking-tight">Characters</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {anime.characters.map((c) => (
              <div key={c.id} className="rounded-xl border border-line bg-surface p-4">
                <p className="font-medium">{c.name}</p>
                <p className="text-xs text-muted-2">{c.role}</p>
                {c.voiceActors.map((va) => (
                  <p key={va.id} className="mt-2 text-xs text-muted">
                    Voiced by <span className="text-foreground">{va.name}</span>
                  </p>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recommendations */}
      {anime.recommendations.length > 0 && (
        <section className="mt-12" aria-label="Similar anime">
          <h2 className="mb-4 text-xl font-semibold tracking-tight">You might also like</h2>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6">
            {anime.recommendations.map((rec) => (
              <AnimeCard key={rec.id} anime={rec} />
            ))}
          </div>
        </section>
      )}

      {/* Reviews & Comments */}
      <div className="mt-12 grid gap-8 lg:grid-cols-2">
        <Comments animeId={anime.id} />
      </div>
    </div>
  );
}
