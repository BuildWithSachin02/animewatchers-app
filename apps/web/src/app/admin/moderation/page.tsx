"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { clientFetch } from "@/lib/client-api";
import { EyeOff, Eye } from "lucide-react";

interface Comment {
  id: string;
  body: string;
  isSpoiler: boolean;
  likes: number;
  dislikes: number;
  hidden: boolean;
  createdAt: string;
  user: { id: string; username: string };
  anime: { id: string; slug: string; title: string };
}

export default function AdminModeration() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-comments"],
    queryFn: () => clientFetch<{ data: Comment[] }>("/admin/moderation/comments"),
  });

  const toggle = useMutation({
    mutationFn: async ({ id, hidden }: { id: string; hidden: boolean }) =>
      clientFetch(`/admin/moderation/comments/${id}`, { method: "PATCH", body: JSON.stringify({ hidden }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-comments"] }),
  });

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Comment Moderation</h1>

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-surface-2" />
          ))}
        </div>
      )}

      <div className="space-y-3">
        {data?.data.map((c) => (
          <div key={c.id} className="rounded-xl border border-line bg-surface p-4">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium">{c.user.username}</span>
              <span className="text-xs text-muted-2">on</span>
              <span className="text-xs text-accent">{c.anime.title}</span>
              {c.isSpoiler && <span className="rounded bg-orange-500/15 px-1.5 py-0.5 text-[10px] text-orange-400">spoiler</span>}
              <button
                onClick={() => toggle.mutate({ id: c.id, hidden: !c.hidden })}
                className={`ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs ${
                  c.hidden ? "text-muted" : "text-muted hover:text-red-400"
                }`}
              >
                {c.hidden ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
                {c.hidden ? "Unhide" : "Hide"}
              </button>
            </div>
            <p className={`mt-2 text-sm text-muted ${c.hidden ? "line-through opacity-50" : ""}`}>{c.body}</p>
            <p className="mt-1 text-xs text-muted-2">
              {c.likes} likes · {c.dislikes} dislikes · {new Date(c.createdAt).toLocaleString()}
            </p>
          </div>
        ))}

        {!isLoading && data?.data.length === 0 && (
          <div className="rounded-xl border border-line bg-surface p-10 text-center text-sm text-muted">
            No comments yet.
          </div>
        )}
      </div>
    </div>
  );
}
