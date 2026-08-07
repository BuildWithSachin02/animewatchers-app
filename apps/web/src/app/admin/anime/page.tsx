"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { clientFetch } from "@/lib/client-api";
import type { AnimeSummaryDto } from "@animeflix/shared";
import { Plus, Eye, EyeOff, Trash2, Loader2 } from "lucide-react";

interface Taxonomy {
  genres: { id: string; name: string }[];
  studios: { id: string; name: string }[];
  characterCount: number;
  voiceActorCount: number;
}

export default function AdminAnime() {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-anime", page],
    queryFn: async () => {
      const r = await clientFetch<{ data: AnimeSummaryDto[]; meta: { page: number; pageSize: number; total: number; totalPages: number } }>(
        `/admin/anime?page=${page}`
      );
      return r;
    },
  });

  const taxonomy = useQuery({
    queryKey: ["admin-taxonomy"],
    queryFn: () => clientFetch<Taxonomy>("/admin/taxonomy"),
  });

  const toggleHide = useMutation({
    mutationFn: async ({ id, isHidden }: { id: string; isHidden: boolean }) =>
      clientFetch(`/admin/anime/${id}`, { method: "PATCH", body: JSON.stringify({ isHidden }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-anime"] }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => clientFetch(`/admin/anime/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-anime"] }),
  });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Anime Library</h1>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add anime
        </button>
      </div>

      {showCreate && (
        <CreateAnimeForm
          genres={taxonomy.data?.genres ?? []}
          studios={taxonomy.data?.studios ?? []}
          onDone={() => {
            setShowCreate(false);
            qc.invalidateQueries({ queryKey: ["admin-anime"] });
          }}
        />
      )}

      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-wide text-muted-2">
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Year</th>
              <th className="px-4 py-3 font-medium">Rating</th>
              <th className="px-4 py-3 font-medium">Views</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading &&
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i}>
                  <td colSpan={7} className="px-4 py-4">
                    <div className="h-4 animate-pulse rounded bg-surface-2" />
                  </td>
                </tr>
              ))}
            {data?.data.map((a) => (
              <tr key={a.id} className="border-b border-line last:border-0 hover:bg-surface-2/50">
                <td className="max-w-[260px] truncate px-4 py-3 font-medium">{a.title}</td>
                <td className="px-4 py-3 text-muted">{a.type}</td>
                <td className="px-4 py-3 text-muted">{a.status}</td>
                <td className="px-4 py-3 text-muted">{a.year}</td>
                <td className="px-4 py-3 text-muted">{a.rating > 0 ? a.rating.toFixed(1) : "—"}</td>
                <td className="px-4 py-3 tabular-nums text-muted">{a.views.toLocaleString()}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => toggleHide.mutate({ id: a.id, isHidden: !a.isFeatured })}
                      className="rounded p-1.5 text-muted hover:text-foreground"
                      title={a.isFeatured ? "Unfeature" : "Feature"}
                    >
                      {a.isFeatured ? <Eye className="h-4 w-4 text-accent" aria-hidden="true" /> : <EyeOff className="h-4 w-4" aria-hidden="true" />}
                    </button>
                    <button
                      onClick={() => remove.mutate(a.id)}
                      className="rounded p-1.5 text-muted hover:text-red-400"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data && data.meta.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page <= 1}
            className="rounded-lg border border-line bg-surface px-4 py-2 text-sm text-muted disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-muted">{page} / {data.meta.totalPages}</span>
          <button
            onClick={() => setPage(Math.min(data.meta.totalPages, page + 1))}
            disabled={page >= data.meta.totalPages}
            className="rounded-lg border border-line bg-surface px-4 py-2 text-sm text-muted disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

function CreateAnimeForm({
  genres,
  studios,
  onDone,
}: {
  genres: { id: string; name: string }[];
  studios: { id: string; name: string }[];
  onDone: () => void;
}) {
  const [form, setForm] = useState({
    title: "",
    synopsis: "",
    type: "TV",
    status: "ONGOING",
    year: new Date().getFullYear(),
  });
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [studioId, setStudioId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: async () =>
      clientFetch("/admin/anime", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          year: Number(form.year),
          genreIds: selectedGenres,
          studioId: studioId || null,
        }),
      }),
    onSuccess: onDone,
    onError: (err) => setError(err instanceof Error ? err.message : "Create failed"),
  });

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (form.title.trim()) create.mutate();
      }}
      className="mb-8 rounded-xl border border-line bg-surface p-6"
    >
      <h2 className="mb-4 font-semibold">Add new anime</h2>
      {error && (
        <p role="alert" className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="af-title" className="mb-1 block text-xs font-medium text-muted-2">Title *</label>
          <input id="af-title" value={form.title} onChange={set("title")} required className="h-10 w-full rounded-lg border border-line bg-background px-3 text-sm focus:border-accent focus:outline-none" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="af-synopsis" className="mb-1 block text-xs font-medium text-muted-2">Synopsis *</label>
          <textarea id="af-synopsis" value={form.synopsis} onChange={set("synopsis")} required rows={4} className="w-full rounded-lg border border-line bg-background px-3 py-2 text-sm focus:border-accent focus:outline-none" />
        </div>
        <div>
          <label htmlFor="af-type" className="mb-1 block text-xs font-medium text-muted-2">Type</label>
          <select id="af-type" value={form.type} onChange={set("type")} className="h-10 w-full rounded-lg border border-line bg-background px-3 text-sm">
            {["TV", "MOVIE", "OVA", "ONA", "SPECIAL"].map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="af-status" className="mb-1 block text-xs font-medium text-muted-2">Status</label>
          <select id="af-status" value={form.status} onChange={set("status")} className="h-10 w-full rounded-lg border border-line bg-background px-3 text-sm">
            {["ONGOING", "COMPLETED", "UPCOMING", "CANCELLED"].map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="af-year" className="mb-1 block text-xs font-medium text-muted-2">Year</label>
          <input id="af-year" type="number" min={1900} max={2100} value={form.year} onChange={set("year")} className="h-10 w-full rounded-lg border border-line bg-background px-3 text-sm" />
        </div>
        <div>
          <label htmlFor="af-studio" className="mb-1 block text-xs font-medium text-muted-2">Studio</label>
          <select id="af-studio" value={studioId} onChange={(e) => setStudioId(e.target.value)} className="h-10 w-full rounded-lg border border-line bg-background px-3 text-sm">
            <option value="">—</option>
            {studios.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <span className="mb-1 block text-xs font-medium text-muted-2">Genres</span>
          <div className="flex flex-wrap gap-2">
            {genres.map((g) => (
              <button
                type="button"
                key={g.id}
                onClick={() =>
                  setSelectedGenres((prev) =>
                    prev.includes(g.id) ? prev.filter((x) => x !== g.id) : [...prev, g.id]
                  )
                }
                className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                  selectedGenres.includes(g.id)
                    ? "border-accent bg-accent/15 text-accent"
                    : "border-line bg-background text-muted hover:text-foreground"
                }`}
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>
      </div>
      <button
        type="submit"
        disabled={create.isPending || !form.title.trim()}
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-50"
      >
        {create.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
        Create anime
      </button>
    </form>
  );
}
