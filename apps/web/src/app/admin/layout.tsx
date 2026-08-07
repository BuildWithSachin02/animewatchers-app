"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-store";
import {
  LayoutDashboard,
  Film,
  Users,
  MessageSquare,
  LogOut,
  ArrowLeft,
} from "lucide-react";

const NAV = [
  { href: "/admin", label: "Analytics", icon: LayoutDashboard },
  { href: "/admin/anime", label: "Anime Library", icon: Film },
  { href: "/admin/moderation", label: "Moderation", icon: MessageSquare },
  { href: "/admin/users", label: "Users", icon: Users },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-xl font-bold">Admin access</h1>
        <p className="mt-3 text-sm text-muted">
          You need to be logged in to view this area.{" "}
          <Link href="/login" className="text-accent hover:underline">Log in</Link>
        </p>
      </div>
    );
  }

  if (user.role === "USER") {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-xl font-bold">Access denied</h1>
        <p className="mt-3 text-sm text-muted">This area is restricted to staff members.</p>
        <Link href="/" className="mt-6 inline-block text-accent hover:underline">Back to home</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-7xl gap-8 px-4 py-8 sm:px-6">
      <aside className="hidden w-52 shrink-0 md:block">
        <Link href="/" className="mb-6 inline-flex items-center gap-1 text-xs text-muted hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to site
        </Link>
        <nav className="space-y-1" aria-label="Admin navigation">
          {NAV.map((item) => {
            const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                  active ? "bg-accent/15 text-accent" : "text-muted hover:bg-surface-2 hover:text-foreground"
                }`}
              >
                <item.icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
          <button
            onClick={() => {
              const rt = useAuth.getState().refreshToken;
              if (rt) {
                import("@/lib/client-api").then(({ clientFetch }) =>
                  clientFetch("/auth/logout", { method: "POST", body: JSON.stringify({ refreshToken: rt }) }).catch(() => {})
                );
              }
              logout();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Log out
          </button>
        </nav>
      </aside>

      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
