"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { EpisodeDetailDto } from "@/lib/api";
import { clientFetch } from "@/lib/client-api";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  PictureInPicture2,
  Settings,
  Gauge,
  SkipBack,
  FastForward,
} from "lucide-react";
import { mediaUrl } from "@/lib/api";

type Quality = { label: string; value: string | null };

const QUALITIES: Quality[] = [
  { label: "Auto", value: null },
  { label: "1080p", value: "1080p" },
  { label: "720p", value: "720p" },
  { label: "480p", value: "480p" },
  { label: "360p", value: "360p" },
];

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

function formatTime(s: number): string {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

export function VideoPlayer({ episode }: { episode: EpisodeDetailDto }) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hlsRef = useRef<import("hls.js").default | null>(null);
  const progressTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(episode.duration || 0);
  const [showControls, setShowControls] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [quality, setQuality] = useState<Quality>(QUALITIES[0]);
  const [server, setServer] = useState(episode.servers[0]);
  const [settingsOpen, setSettingsOpen] = useState<"quality" | "speed" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastSaved, setLastSaved] = useState(0);

  const controlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hideControls = useCallback(() => {
    if (controlsTimer.current) clearTimeout(controlsTimer.current);
    controlsTimer.current = setTimeout(() => {
      if (!videoRef.current?.paused) setShowControls(false);
    }, 3000);
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      const p = v.play();
      if (p && typeof (p as Promise<void>)?.catch === "function") {
        (p as Promise<void>).catch((err) => {
          if (err?.name === "AbortError") return;
          console.warn("Video play failed:", err);
        });
      }
    } else {
      v.pause();
    }
  }, []);

  // Source selection (HLS / direct)
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !server?.url) {
      setError(server ? "This server has no video URL configured yet. Try another server." : "No streaming server available.");
      return;
    }
    setError(null);
    const url = server.url;

    const cleanupHls = () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
    cleanupHls();

    if (url.includes(".m3u8") && typeof window !== "undefined") {
      import("hls.js").then(({ default: Hls }) => {
        if (!Hls.isSupported()) {
          setError("HLS is not supported in this browser.");
          return;
        }
        const hls = new Hls({ enableWorker: true });
        hlsRef.current = hls;
        hls.loadSource(url);
        hls.attachMedia(v);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          setDuration(v.duration || episode.duration);
        });
      });
    } else {
      v.src = url;
    }
    v.load();
    setCurrentTime(0);
    setPlaying(false);
  }, [server, episode.duration]);

  // Fullscreen & PiP callbacks (defined early so effects can reference them)
  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen().catch(() => {});
      setFullscreen(true);
    } else {
      await document.exitFullscreen();
      setFullscreen(false);
    }
  }, []);

  const togglePiP = useCallback(async () => {
    const v = videoRef.current;
    if (!v) return;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await v.requestPictureInPicture();
    } catch {
      // ignore
    }
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      switch (e.key.toLowerCase()) {
        case " ":
        case "k":
          e.preventDefault();
          togglePlay();
          break;
        case "arrowright":
          if (videoRef.current) videoRef.current.currentTime += 10;
          break;
        case "arrowleft":
          if (videoRef.current) videoRef.current.currentTime -= 10;
          break;
        case "m":
          if (videoRef.current) {
            videoRef.current.muted = !videoRef.current.muted;
            setMuted(videoRef.current.muted);
          }
          break;
        case "f":
          void toggleFullscreen();
          break;
        case ".":
          if (videoRef.current && episode.next)
            router.push(`/watch/${episode.anime.slug}/${episode.next}`);
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePlay, toggleFullscreen, episode.next, episode.anime.slug, router]);

  // Progress reporting
  useEffect(() => {
    progressTimer.current = setInterval(async () => {
      const v = videoRef.current;
      if (!v || !v.currentTime) return;
      const dur = v.duration || episode.duration;
      if (Math.abs(v.currentTime - lastSaved) < 10) return;
      setLastSaved(v.currentTime);
      const completed = dur > 0 && v.currentTime / dur > 0.92;
      await clientFetch("/progress", {
        method: "POST",
        body: JSON.stringify({
          animeId: episode.animeId,
          episodeId: episode.id,
          position: Math.floor(v.currentTime),
          duration: Math.floor(dur),
          completed,
        }),
      }).catch(() => {});
      if (completed && episode.next) {
        router.replace(`/watch/${episode.anime.slug}/${episode.next}`);
      }
    }, 15000);
    return () => {
      if (progressTimer.current) clearInterval(progressTimer.current);
    };
  }, [episode, lastSaved, router]);

  const seekTo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Number(e.target.value);
    setCurrentTime(v.currentTime);
  };

  return (
    <div
      ref={containerRef}
      className="group/player relative aspect-video w-full overflow-hidden rounded-xl border border-line bg-black"
      onMouseMove={() => {
        setShowControls(true);
        hideControls();
      }}
      onMouseLeave={() => setShowControls(true)}
    >
      <video
        ref={videoRef}
        className="h-full w-full"
        poster={mediaUrl(episode.thumbnail) ?? undefined}
        onClick={togglePlay}
        onPlay={() => { setPlaying(true); hideControls(); }}
        onPause={() => { setPlaying(false); setShowControls(true); }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || episode.duration)}
        onVolumeChange={(e) => {
          setMuted(e.currentTarget.muted);
          setVolume(e.currentTarget.volume);
        }}
        crossOrigin="anonymous"
      />

      {error && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/80 p-6 text-center">
          <p className="max-w-md text-sm text-muted">{error}</p>
        </div>
      )}

      {/* Big play button */}
      {!playing && !error && (
        <button
          onClick={togglePlay}
          className="absolute left-1/2 top-1/2 z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-accent/90 text-white transition-transform hover:scale-105"
          aria-label="Play"
        >
          <Play className="h-7 w-7 fill-current" aria-hidden="true" />
        </button>
      )}

      {/* Controls */}
      <div
        className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 to-transparent px-4 pb-3 pt-10 transition-opacity ${
          showControls ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        {/* Progress */}
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={1}
          value={currentTime}
          onChange={seekTo}
          className="h-1 w-full cursor-pointer appearance-none rounded bg-surface-2 accent-[color:var(--accent)]"
          aria-label="Seek"
        />

        <div className="mt-1 flex items-center gap-2 sm:gap-3">
          <button onClick={togglePlay} aria-label={playing ? "Pause" : "Play"} className="p-1.5 text-white hover:text-accent">
            {playing ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}
          </button>

          <button
            onClick={() => {
              const v = videoRef.current;
              if (v) v.currentTime = Math.max(0, v.currentTime - 10);
            }}
            aria-label="Back 10 seconds"
            className="hidden p-1.5 text-white hover:text-accent sm:block"
          >
            <SkipBack className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            onClick={() => {
              const v = videoRef.current;
              if (v) v.currentTime = Math.min(v.duration || 0, v.currentTime + 10);
            }}
            aria-label="Forward 10 seconds"
            className="hidden p-1.5 text-white hover:text-accent sm:block"
          >
            <FastForward className="h-5 w-5" aria-hidden="true" />
          </button>

          <span className="text-xs text-white/80 tabular-nums">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>

          <div className="ml-auto flex items-center gap-1">
            {/* Server switch */}
            {episode.servers.length > 1 && (
              <select
                value={server?.id}
                onChange={(e) => {
                  const s = episode.servers.find((x) => x.id === e.target.value);
                  if (s) setServer(s);
                }}
                className="rounded bg-black/50 px-2 py-1 text-xs text-white/80 focus:outline-none"
                aria-label="Streaming server"
              >
                {episode.servers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}

            {/* Speed & quality */}
            <div className="relative">
              <button
                onClick={() => setSettingsOpen(settingsOpen === "speed" ? null : "speed")}
                aria-label="Playback speed"
                className="rounded p-1.5 text-white hover:text-accent"
              >
                <Gauge className="h-5 w-5" aria-hidden="true" />
              </button>
              {settingsOpen === "speed" && (
                <div className="absolute bottom-full right-0 mb-2 w-28 rounded-lg border border-line bg-surface p-1">
                  {SPEEDS.map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        if (videoRef.current) videoRef.current.playbackRate = s;
                        setSpeed(s);
                        setSettingsOpen(null);
                      }}
                      className={`block w-full rounded px-2 py-1 text-left text-xs hover:bg-surface-2 ${
                        speed === s ? "text-accent" : "text-muted"
                      }`}
                    >
                      {s === 1 ? "Normal" : `${s}x`}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                onClick={() => setSettingsOpen(settingsOpen === "quality" ? null : "quality")}
                aria-label="Quality"
                className="rounded p-1.5 text-white hover:text-accent"
              >
                <Settings className="h-5 w-5" aria-hidden="true" />
              </button>
              {settingsOpen === "quality" && (
                <div className="absolute bottom-full right-0 mb-2 w-28 rounded-lg border border-line bg-surface p-1">
                  {QUALITIES.map((q) => (
                    <button
                      key={q.label}
                      onClick={() => {
                        setQuality(q);
                        setSettingsOpen(null);
                      }}
                      className={`block w-full rounded px-2 py-1 text-left text-xs hover:bg-surface-2 ${
                        quality.label === q.label ? "text-accent" : "text-muted"
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => {
                const v = videoRef.current;
                if (v) {
                  v.muted = !v.muted;
                  setMuted(v.muted);
                }
              }}
              aria-label={muted ? "Unmute" : "Mute"}
              className="rounded p-1.5 text-white hover:text-accent"
            >
              {muted || volume === 0 ? <VolumeX className="h-5 w-5" aria-hidden="true" /> : <Volume2 className="h-5 w-5" aria-hidden="true" />}
            </button>

            <button onClick={() => void togglePiP()} aria-label="Picture in picture" className="hidden rounded p-1.5 text-white hover:text-accent sm:block">
              <PictureInPicture2 className="h-5 w-5" aria-hidden="true" />
            </button>

            <button onClick={() => void toggleFullscreen()} aria-label="Fullscreen" className="rounded p-1.5 text-white hover:text-accent">
              {fullscreen ? <Minimize className="h-5 w-5" aria-hidden="true" /> : <Maximize className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
