"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { clientFetch } from "@/lib/client-api";
import { Ban, ShieldCheck } from "lucide-react";

interface User {
  id: string;
  username: string;
  email: string;
  avatar: string | null;
  role: "USER" | "EDITOR" | "MODERATOR" | "ADMIN";
  isBlocked: boolean;
  emailVerified: boolean;
  createdAt: string;
}

const ROLES = ["USER", "EDITOR", "MODERATOR", "ADMIN"] as const;

export default function AdminUsers() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => clientFetch<{ data: User[] }>("/admin/users"),
  });

  const update = useMutation({
    mutationFn: async ({ id, role, isBlocked }: { id: string; role?: User["role"]; isBlocked?: boolean }) =>
      clientFetch(`/admin/users/${id}`, { method: "PATCH", body: JSON.stringify({ role, isBlocked }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Users</h1>

      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-wide text-muted-2">
              <th className="px-4 py-3 font-medium">User</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Joined</th>
            </tr>
          </thead>
          <tbody>
            {isLoading &&
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i}>
                  <td colSpan={5} className="px-4 py-4">
                    <div className="h-4 animate-pulse rounded bg-surface-2" />
                  </td>
                </tr>
              ))}
            {data?.data.map((u) => (
              <tr key={u.id} className="border-b border-line last:border-0 hover:bg-surface-2/50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent/20 text-xs font-semibold text-accent">
                      {u.username.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="font-medium">{u.username}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-muted">{u.email}</td>
                <td className="px-4 py-3">
                  <select
                    value={u.role}
                    onChange={(e) => update.mutate({ id: u.id, role: e.target.value as User["role"] })}
                    className="h-8 rounded-md border border-line bg-background px-2 text-xs focus:border-accent focus:outline-none"
                    aria-label={`Role for ${u.username}`}
                  >
                    {ROLES.map((r) => <option key={r}>{r}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => update.mutate({ id: u.id, isBlocked: !u.isBlocked })}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs ${
                      u.isBlocked
                        ? "bg-red-500/15 text-red-400"
                        : "bg-surface-2 text-muted hover:text-foreground"
                    }`}
                  >
                    {u.isBlocked ? <Ban className="h-3.5 w-3.5" aria-hidden="true" /> : <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}
                    {u.isBlocked ? "Blocked" : "Active"}
                  </button>
                </td>
                <td className="px-4 py-3 text-xs text-muted-2">
                  {new Date(u.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
