import type { Metadata } from "next";
import { Suspense } from "react";
import BrowseClient from "@/components/browse-client";

export const metadata: Metadata = {
  title: "Anime Movies",
  description: "Browse the best anime movies in HD.",
};

export default function MoviesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="h-9 w-56 animate-pulse rounded-lg bg-surface-2" />
        </div>
      }
    >
      <BrowseClient initialType="MOVIE" />
    </Suspense>
  );
}
