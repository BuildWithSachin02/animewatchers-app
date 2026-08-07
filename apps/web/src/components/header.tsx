"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/lib/auth-store";
import { mediaUrl } from "@/lib/api";
import { clientFetch } from "@/lib/client-api";
import { Search, LogOut, Menu, X, Film } from "lucide-react";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/browse?sort=latest", label: "New Releases" },
  { href: "/browse?sort=popularity", label: "Popular" },
  { href: "/movies", label: "Movies" },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2" aria-label="AnimeFlix home">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15">
            <Film className="h-4 w-4 text-accent" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold tracking-tight">AnimeFlix</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {NAV.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-3 py-2 text-sm transition-colors ${
                  active
                    ? "text-foreground"
                    : "text-muted hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <form onSubmit={onSearch} role="search" className="hidden lg:block">
            <label className="sr-only" htmlFor="header-search">
              Search anime
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-2" aria-hidden="true" />
              <input
                id="header-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search anime, genre, studio..."
                className="h-9 w-56 rounded-lg border border-line bg-surface pl-9 pr-3 text-sm placeholder:text-muted-2 focus:border-accent focus:outline-none"
              />
            </div>
          </form>

          <button
            onClick={() => setSearchOpen(!searchOpen)}
            className="rounded-md p-2 text-muted hover:text-foreground lg:hidden"
            aria-label="Open search"
          >
            <Search className="h-5 w-5" aria-hidden="true" />
          </button>

          {user ? (
            <div className="flex items-center gap-1">
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-surface-2"
                aria-label={`Profile: ${user.username}`}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent/20 text-xs font-semibold text-accent">
                  {user.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={mediaUrl(user.avatar) ?? undefined} alt="" className="h-7 w-7 rounded-full object-cover" />
                  ) : (
                    user.username.slice(0, 2).toUpperCase()
                  )}
                </span>
                <span className="hidden sm:inline">{user.username}</span>
              </Link>
              <button
                onClick={async () => {
                  const rt = useAuth.getState().refreshToken;
                  if (rt) await clientFetch("/auth/logout", { method: "POST", body: JSON.stringify({ refreshToken: rt }) }).catch(() => {});
                  logout();
                  router.push("/");
                }}
                className="rounded-md p-2 text-muted hover:text-foreground"
                aria-label="Log out"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="rounded-md px-3 py-2 text-sm text-muted hover:text-foreground"
            >
              Log in
            </Link>
          )}

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-md p-2 text-muted hover:text-foreground md:hidden"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-line bg-background p-4 lg:hidden">
          <form onSubmit={onSearch} role="search">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-2" aria-hidden="true" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search anime..."
                className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm placeholder:text-muted-2 focus:border-accent focus:outline-none"
              />
            </div>
          </form>
        </div>
      )}

      {mobileOpen && (
        <nav className="border-t border-line bg-background p-4 md:hidden" aria-label="Mobile navigation">
          <div className="flex flex-col gap-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm text-muted hover:bg-surface-2 hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
