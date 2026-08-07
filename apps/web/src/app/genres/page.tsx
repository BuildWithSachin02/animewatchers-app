import type { Metadata } from "next";
import { getHome } from "@/lib/api";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Genres",
  description: "Browse anime by genre.",
};

export default async function GenresPage() {
  const home = await getHome();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Genres</h1>
      <p className="mt-2 text-sm text-muted">Explore the anime library by category.</p>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {home.genres.map((g) => (
          <a
            key={g.id}
            href={`/browse?genre=${g.slug}`}
            className="group rounded-xl border border-line bg-surface p-5 transition-colors hover:border-accent/50"
          >
            <p className="font-medium group-hover:text-accent">{g.name}</p>
            <p className="mt-1 text-sm text-muted-2">{g.count} titles</p>
          </a>
        ))}
      </div>
    </div>
  );
}
