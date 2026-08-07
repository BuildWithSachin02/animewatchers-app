import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEpisode } from "@/lib/api";
import { VideoPlayer } from "@/components/video-player";
import { ChevronLeft, ChevronRight, ListVideo } from "lucide-react";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; episode: string }>;
}): Promise<Metadata> {
  const { slug, episode } = await params;
  try {
    const data = await getEpisode(slug, Number(episode));
    return {
      title: `Episode ${data.number} — ${data.anime.title}`,
      description: `Watch ${data.anime.title} Episode ${data.number} online in HD.`,
      openGraph: {
        title: `${data.anime.title} — Episode ${data.number}`,
        type: "video.episode",
        images: data.anime.poster ? [{ url: data.anime.poster }] : undefined,
      },
    };
  } catch {
    return { title: "Not found" };
  }
}

export default async function WatchPage({
  params,
}: {
  params: Promise<{ slug: string; episode: string }>;
}) {
  const { slug, episode } = await params;
  let data;
  try {
    data = await getEpisode(slug, Number(episode));
  } catch {
    notFound();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-2">
        <ol className="flex items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-foreground">Home</Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={`/anime/${data.anime.slug}`} className="hover:text-foreground">
              {data.anime.title}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-muted">Episode {data.number}</li>
        </ol>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <VideoPlayer episode={data} />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
              {data.anime.title} — Episode {data.number}
            </h1>
            <div className="flex items-center gap-2">
              {data.prev ? (
                <Link
                  href={`/watch/${slug}/${data.prev}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-muted transition-colors hover:border-accent/50 hover:text-foreground"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Prev
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-sm text-muted-2 opacity-50">
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Prev
                </span>
              )}
              {data.next ? (
                <Link
                  href={`/watch/${slug}/${data.next}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-accent/90"
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-sm text-muted-2 opacity-50">
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </span>
              )}
            </div>
          </div>

          {data.servers.length > 1 && (
            <p className="mt-3 text-xs text-muted-2">
              {data.servers.length} streaming servers available. Switch servers in the player if playback fails.
            </p>
          )}
        </div>

        <aside className="lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pr-1" aria-label="Episode list">
          <div className="mb-3 flex items-center gap-2 text-sm font-medium">
            <ListVideo className="h-4 w-4 text-accent" aria-hidden="true" />
            Episodes
          </div>
          <div className="flex flex-wrap gap-2 lg:grid lg:grid-cols-4 lg:gap-2">
            {data.anime.episodeCount > 0 ? (
              Array.from({ length: data.anime.episodeCount }, (_, i) => i + 1).map((n) => (
                <Link
                  key={n}
                  href={`/watch/${slug}/${n}`}
                  aria-current={n === data.number ? "page" : undefined}
                  className={`flex h-10 w-10 items-center justify-center rounded-lg border text-sm transition-colors ${
                    n === data.number
                      ? "border-accent bg-accent text-white"
                      : "border-line bg-surface text-muted hover:border-accent/50 hover:text-foreground"
                  }`}
                >
                  {n}
                </Link>
              ))
            ) : (
              <p className="text-sm text-muted-2">No episodes listed.</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
