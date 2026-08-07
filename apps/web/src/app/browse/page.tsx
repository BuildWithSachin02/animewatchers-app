import type { Metadata } from "next";
import { Suspense } from "react";
import BrowseClient from "@/components/browse-client";

export const metadata: Metadata = {
  title: "Browse Anime",
  description: "Search and browse the anime library by title, genre, type, status, year and more.",
};

export default function BrowsePage() {
  return (
    <Suspense fallback={<BrowseSkeleton />}>
      <BrowseClient />
    </Suspense>
  );
}

function BrowseSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="h-9 w-56 animate-pulse rounded-lg bg-surface-2" />
      <div className="mt-8 grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="aspect-[2/3] animate-pulse rounded-lg bg-surface-2" />
        ))}
      </div>
    </div>
  );
}
