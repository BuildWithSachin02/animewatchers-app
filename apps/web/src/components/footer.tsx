import Link from "next/link";

const LINKS = [
  {
    title: "Browse",
    items: [
      { label: "Trending", href: "/browse?sort=trending" },
      { label: "New Releases", href: "/browse?sort=latest" },
      { label: "Top Rated", href: "/browse?sort=rating" },
      { label: "Popular", href: "/browse?sort=popularity" },
    ],
  },
  {
    title: "Discover",
    items: [
      { label: "Movies", href: "/movies" },
      { label: "Seasonal", href: "/browse?season=SUMMER" },
      { label: "Upcoming", href: "/browse?status=UPCOMING" },
      { label: "Genres", href: "/genres" },
    ],
  },
  {
    title: "Account",
    items: [
      { label: "Log in", href: "/login" },
      { label: "Create account", href: "/register" },
      { label: "Profile", href: "/profile" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-line bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-5">
          <div className="col-span-2">
            <p className="text-lg font-semibold tracking-tight">AnimeFlix</p>
            <p className="mt-2 max-w-sm text-sm text-muted">
              A premium anime streaming experience. Minimal, fast, and made for fans.
            </p>
          </div>
          {LINKS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="text-sm font-medium text-foreground">{col.title}</p>
              <ul className="mt-3 space-y-2">
                {col.items.map((item) => (
                  <li key={item.label}>
                    <Link href={item.href} className="text-sm text-muted transition-colors hover:text-foreground">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-line pt-6 text-xs text-muted-2 sm:flex-row">
          <p>© {new Date().getFullYear()} AnimeFlix. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="/" className="hover:text-muted">Terms</Link>
            <Link href="/" className="hover:text-muted">Privacy</Link>
            <Link href="/" className="hover:text-muted">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
