"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-store";
import { clientFetch } from "@/lib/client-api";
import { Star } from "lucide-react";

export function RatingWidget({ animeId }: { animeId: string }) {
  const user = useAuth((s) => s.user);
  const [score, setScore] = useState(0);
  const [hover, setHover] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const submit = async (s: number) => {
    if (!user || saving) return;
    setSaving(true);
    try {
      await clientFetch("/reviews/rate", {
        method: "POST",
        body: JSON.stringify({ animeId, score: s }),
      });
      setScore(s);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      // ignore
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-muted">
        {user ? (saved ? "Rated!" : "Rate:") : "Rate:"}
      </span>
      <div className="flex items-center gap-0.5" role="radiogroup" aria-label="Rate this anime">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => (
          <button
            key={s}
            onClick={() => submit(s)}
            onMouseEnter={() => setHover(s)}
            onMouseLeave={() => setHover(0)}
            disabled={!user || saving}
            aria-label={`Rate ${s} out of 10`}
            className={`transition-colors disabled:cursor-not-allowed ${
              (hover || score) >= s
                ? "text-amber-400"
                : "text-muted-2 hover:text-amber-400/60"
            }`}
          >
            <Star className={`h-4 w-4 ${(hover || score) >= s ? "fill-current" : ""}`} aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}
