"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useAuth } from "@/lib/auth-store";
import { clientFetch } from "@/lib/client-api";
import { getComments, type CommentDto, mediaUrl } from "@/lib/api";
import { ThumbsUp, ThumbsDown, Send } from "lucide-react";

function timeAgo(date: string): string {
  const s = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(date).toLocaleDateString();
}

function CommentItem({
  comment,
  animeId,
  onReply,
}: {
  comment: CommentDto;
  animeId: string;
  onReply: (parentId: string, username: string) => void;
}) {
  const user = useAuth((s) => s.user);
  const qc = useQueryClient();

  const vote = useMutation({
    mutationFn: async (value: "like" | "dislike") => {
      if (!user) throw new Error("login required");
      return clientFetch(`/comments/${comment.id}/vote`, {
        method: "POST",
        body: JSON.stringify({ value }),
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["comments", animeId] }),
  });

  return (
    <article className="flex gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/20 text-xs font-semibold text-accent">
        {comment.user.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={mediaUrl(comment.user.avatar) ?? undefined} alt="" className="h-8 w-8 rounded-full object-cover" />
        ) : (
          comment.user.username.slice(0, 2).toUpperCase()
        )}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{comment.user.username}</span>
          <span className="text-xs text-muted-2">{timeAgo(comment.createdAt)}</span>
        </div>
        {comment.isSpoiler ? (
          <details className="mt-1">
            <summary className="cursor-pointer text-sm text-accent">Spoiler — click to reveal</summary>
            <p className="mt-1 text-sm leading-relaxed text-muted">{comment.body}</p>
          </details>
        ) : (
          <p className="mt-1 text-sm leading-relaxed text-muted">{comment.body}</p>
        )}
        <div className="mt-1.5 flex items-center gap-3 text-xs text-muted-2">
          <button
            onClick={() => vote.mutate("like")}
            className="flex items-center gap-1 hover:text-foreground"
            aria-label="Like"
          >
            <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
            {comment.likes > 0 && comment.likes}
          </button>
          <button
            onClick={() => vote.mutate("dislike")}
            className="flex items-center gap-1 hover:text-foreground"
            aria-label="Dislike"
          >
            <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
            {comment.dislikes > 0 && comment.dislikes}
          </button>
          <button
            onClick={() => onReply(comment.id, comment.user.username)}
            className="hover:text-foreground"
          >
            Reply
          </button>
          {comment.replyCount > 0 && (
            <span>{comment.replyCount} replies</span>
          )}
        </div>
        {comment.replies?.map((r) => (
          <div key={r.id} className="mt-3 border-l border-line pl-3">
            <CommentItem comment={r} animeId={animeId} onReply={onReply} />
          </div>
        ))}
      </div>
    </article>
  );
}

export function Comments({ animeId }: { animeId: string }) {
  const user = useAuth((s) => s.user);
  const [body, setBody] = useState("");
  const [isSpoiler, setIsSpoiler] = useState(false);
  const [replyingTo, setReplyingTo] = useState<{ id: string; username: string } | null>(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["comments", animeId],
    queryFn: () => getComments(animeId),
  });

  const comments = Array.isArray(data) ? data : data?.data ?? [];
  const total = Array.isArray(data) ? data.length : data?.meta?.total ?? comments.length;

  const post = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("login required");
      return clientFetch("/comments", {
        method: "POST",
        body: JSON.stringify({
          animeId,
          body,
          isSpoiler,
          parentId: replyingTo?.id ?? undefined,
        }),
      });
    },
    onSuccess: () => {
      setBody("");
      setIsSpoiler(false);
      setReplyingTo(null);
      qc.invalidateQueries({ queryKey: ["comments", animeId] });
    },
  });

  return (
    <section aria-label="Comments">
      <h2 className="mb-4 text-xl font-semibold tracking-tight">
        Comments{" "}
        {typeof total === "number" && (
          <span className="text-sm font-normal text-muted-2">({total})</span>
        )}
      </h2>

      {user ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (body.trim()) post.mutate();
          }}
          className="mb-6"
        >
          {replyingTo && (
            <p className="mb-2 text-sm text-muted">
              Replying to <span className="text-accent">{replyingTo.username}</span>{" "}
              <button
                type="button"
                onClick={() => setReplyingTo(null)}
                className="ml-1 text-xs underline"
              >
                cancel
              </button>
            </p>
          )}
          <div className="flex items-start gap-2">
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share your thoughts... (spoiler? mark it below)"
              rows={3}
              className="flex-1 resize-none rounded-lg border border-line bg-surface p-3 text-sm placeholder:text-muted-2 focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              disabled={!body.trim() || post.isPending}
              className="flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent/90 disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Post
            </button>
          </div>
          <label className="mt-2 flex w-fit cursor-pointer items-center gap-2 text-xs text-muted">
            <input
              type="checkbox"
              checked={isSpoiler}
              onChange={(e) => setIsSpoiler(e.target.checked)}
              className="accent-[color:var(--accent)]"
            />
            Contains spoilers
          </label>
        </form>
      ) : (
        <p className="mb-6 rounded-lg border border-line bg-surface p-4 text-sm text-muted">
          <Link href="/login" className="text-accent hover:underline">Log in</Link> to join the
          conversation.
        </p>
      )}

      <div className="space-y-5">
        {isLoading && <p className="text-sm text-muted-2">Loading comments...</p>}
        {!isLoading && comments.length === 0 && (
          <p className="text-sm text-muted-2">No comments yet. Be the first!</p>
        )}
        {comments.map((c) => (
          <CommentItem
            key={c.id}
            comment={c}
            animeId={animeId}
            onReply={(id, username) => {
              setReplyingTo({ id, username });
              setBody(`@${username} `);
            }}
          />
        ))}
      </div>
    </section>
  );
}
