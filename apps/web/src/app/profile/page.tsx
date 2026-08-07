"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-store";
import { clientFetch } from "@/lib/client-api";
import { mediaUrl } from "@/lib/api";

interface ProfileData {
  history: { animeId: string; animeSlug: string; animeTitle: string; poster: string | null; position: number; updatedAt: string }[];
  bookmarks: { id: string; animeId: string; animeSlug: string; animeTitle: string; poster: string | null; year: number | null; status: string; createdAt: string }[];
}

const BOOKMARK_TITLES: Record<string, string> = {
  WATCHING: "Currently Watching",
  COMPLETED: "Completed",
  PLANNED: "Watch Later",
  ON_HOLD: "On Hold",
  DROPPED: "Dropped",
};

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["profile"],
    queryFn: () => clientFetch<ProfileData>("/users/me"),
    enabled: !!user,
  });

  if (!user) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-20 text-center sm:px-6">
        <h1 className="text-2xl font-bold">Not logged in</h1>
        <p className="mt-3 text-muted">
          <Link href="/login" className="text-accent hover:underline">Log in</Link> to view your profile.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent/20 text-xl font-semibold text-accent">
          {user.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mediaUrl(user.avatar) ?? undefined} alt="" className="h-16 w-16 rounded-full object-cover" />
          ) : (
            user.username.slice(0, 2).toUpperCase()
          )}
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{user.username}</h1>
          <p className="text-sm text-muted">
            {user.email}
            {user.emailVerified ? " · verified" : " · unverified"}
          </p>
        </div>
        <div className="ml-auto flex gap-2">
          {user.role !== "USER" && (
            <Link
              href="/admin"
              className="rounded-lg bg-surface-2 px-4 py-2 text-sm text-muted transition-colors hover:text-foreground"
            >
              Admin dashboard
            </Link>
          )}
          <button
            onClick={() => {
              const rt = useAuth.getState().refreshToken;
              if (rt) clientFetch("/auth/logout", { method: "POST", body: JSON.stringify({ refreshToken: rt }) }).catch(() => {});
              logout();
            }}
            className="rounded-lg border border-line px-4 py-2 text-sm text-muted hover:text-foreground"
          >
            Log out
          </button>
        </div>
      </div>

      <div className="mt-10 space-y-10">
        {isLoading && <p className="text-sm text-muted-2">Loading...</p>}

        {data?.history.length ? (
          <section aria-label="Watch history">
            <h2 className="mb-4 text-xl font-semibold tracking-tight">Continue Watching</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {data.history.map((h) => (
                <Link
                  key={h.animeId}
                  href={`/anime/${h.animeSlug}`}
                  className="group block"
                >
                  <div className="aspect-[2/3] overflow-hidden rounded-lg border border-line bg-surface">
                    {h.poster ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={mediaUrl(h.poster) ?? undefined} alt="" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                    ) : (
                      <div className="flex h-full items-center justify-center p-4 text-center text-xs text-muted-2">{h.animeTitle}</div>
                    )}
                  </div>
                  <p className="mt-2 line-clamp-1 text-sm font-medium">{h.animeTitle}</p>
                  <p className="text-xs text-muted-2">{Math.floor(h.position / 60)}m watched</p>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {data?.bookmarks.length ? (
          <section aria-label="Bookmarks">
            <h2 className="mb-4 text-xl font-semibold tracking-tight">My Library</h2>
            <div className="space-y-8">
              {Object.keys(BOOKMARK_TITLES).map((status) => {
                const items = data.bookmarks.filter((b) => b.status === status);
                if (!items.length) return null;
                return (
                  <div key={status}>
                    <h3 className="mb-3 text-sm font-medium text-muted">{BOOKMARK_TITLES[status]}</h3>
                    <div className="flex flex-wrap gap-x-4 gap-y-6">
                      {items.map((b) => (
                        <Link
                          key={b.id}
                          href={`/anime/${b.animeSlug}`}
                          className="group block w-32 sm:w-36"
                        >
                          <div className="aspect-[2/3] overflow-hidden rounded-lg border border-line bg-surface">
                            {b.poster ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={mediaUrl(b.poster) ?? undefined} alt="" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                            ) : (
                              <div className="flex h-full items-center justify-center p-3 text-center text-xs text-muted-2">{b.animeTitle}</div>
                            )}
                          </div>
                          <p className="mt-2 line-clamp-2 text-sm font-medium">{b.animeTitle}</p>
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        {data && !data.history.length && !data.bookmarks.length && (
          <div className="rounded-xl border border-line bg-surface p-10 text-center">
            <p className="text-muted">No activity yet. Start watching and adding to your library!</p>
          </div>
        )}
      </div>
    </div>
  );
}
