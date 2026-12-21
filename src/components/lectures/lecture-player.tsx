"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { usePathname } from "next/navigation";
import { Play, Pause, Maximize, Minimize } from "lucide-react";
import { SignInGateModal } from "@/components/auth/sign-in-gate-modal";
import { useLocale } from "@/lib/i18n/locale-provider";
import { getVisitorId } from "@/lib/visitor-id";

/**
 * Self-hosted-feeling YouTube player.
 *
 * The lecture video is still served by YouTube, but YouTube's own control bar
 * is hidden (controls=0) and we draw our own play / seek / fullscreen controls.
 * That removes every one-click route off the portal — the YouTube logo, the
 * "Watch on YouTube" / "More videos" buttons, the share link and the clickable
 * title — and a full-surface click shield stops any stray click from reaching
 * the YouTube surface (including related-video end screens). Because our chrome
 * lives in a wrapper we fullscreen ourselves, the lockdown holds in fullscreen
 * too.
 *
 * It also folds in the two behaviours that used to be separate components:
 *  - STUDENT: report real watched seconds to /api/lectures/[id]/watch-ping.
 *  - GUEST:   allow a short free preview (counted across lectures in this
 *             browser), then pause and show the sign-in prompt.
 *
 * NOTE: this is not DRM. A viewer with browser devtools can still read the
 * video id. True "cannot be opened outside the portal" needs self-hosted files
 * behind signed/DRM URLs.
 */

type Role = "STUDENT" | "GUEST" | "OTHER";

type YTPlayerState = {
  PLAYING: number;
  PAUSED: number;
  ENDED: number;
  BUFFERING: number;
  CUED: number;
  UNSTARTED: number;
};
type YTPlayer = {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  destroy: () => void;
};
type YTPlayerEvent = { data: number; target: YTPlayer };
type YTNamespace = {
  Player: new (
    el: HTMLElement | string,
    opts: {
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (e: { target: YTPlayer }) => void;
        onStateChange?: (e: YTPlayerEvent) => void;
      };
    }
  ) => YTPlayer;
  PlayerState: YTPlayerState;
};

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const FLUSH_INTERVAL_SEC = 20;
const GUEST_FREE_SECONDS = 1 * 60;
const GUEST_STORAGE_KEY = "ps_guest_lec_seconds";

let apiLoadPromise: Promise<YTNamespace> | null = null;

function loadYoutubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiLoadPromise) return apiLoadPromise;

  apiLoadPromise = new Promise((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      resolve(window.YT as YTNamespace);
    };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(tag);
    }
  });
  return apiLoadPromise;
}

function readGuestSeconds(): number {
  try {
    return Math.max(0, parseInt(localStorage.getItem(GUEST_STORAGE_KEY) ?? "0", 10) || 0);
  } catch {
    return 0;
  }
}

function sendPing(lectureId: string, deltaSeconds: number, useBeacon: boolean) {
  if (deltaSeconds <= 0) return;
  const url = `/api/lectures/${lectureId}/watch-ping`;
  const payload = JSON.stringify({ deltaSeconds, visitorKey: getVisitorId() });
  if (useBeacon && navigator.sendBeacon) {
    navigator.sendBeacon(url, new Blob([payload], { type: "application/json" }));
  } else {
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  }
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const s = Math.floor(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  const ss = String(r).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function LecturePlayer({
  videoId,
  lectureId,
  role,
}: {
  videoId: string;
  lectureId: string;
  role: Role;
}) {
  const { t } = useLocale();
  const pathname = usePathname();

  const wrapperRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);

  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [gated, setGated] = useState(false);

  // Live refs so the interval callbacks read current values without re-binding.
  const playingRef = useRef(false);
  const gatedRef = useRef(false);
  const pendingSecondsRef = useRef(0); // student watch-ping accumulator
  const guestSecondsRef = useRef(0); // guest free-preview accumulator
  const seekingRef = useRef(false); // pause the UI poll while the user drags
  const seekValueRef = useRef(0); // pending position while dragging the seek bar

  // --- Build the YouTube player once ---
  useEffect(() => {
    let cancelled = false;

    loadYoutubeApi().then((YT) => {
      if (cancelled || !hostRef.current) return;

      const player = new YT.Player(hostRef.current, {
        videoId,
        playerVars: {
          controls: 0, // hide YouTube's control bar (logo, "More videos", share, fullscreen)
          rel: 0,
          modestbranding: 1,
          iv_load_policy: 3, // hide annotations / cards
          playsinline: 1,
          disablekb: 1, // our own keyboard-free surface
          fs: 0, // we provide fullscreen on the wrapper
          origin: window.location.origin,
        },
        events: {
          onReady: (e) => {
            if (cancelled) return;
            playerRef.current = e.target;
            setDuration(e.target.getDuration() || 0);
            setReady(true);
          },
          onStateChange: (e) => {
            const isPlaying = e.data === YT.PlayerState.PLAYING;
            playingRef.current = isPlaying;
            setPlaying(isPlaying);
            if (e.data === YT.PlayerState.ENDED) setPlaying(false);
            if (duration === 0) {
              const d = e.target.getDuration();
              if (d) setDuration(d);
            }
          },
        },
      });
      playerRef.current = player;
    });

    return () => {
      cancelled = true;
      playerRef.current?.destroy();
      playerRef.current = null;
    };
    // videoId/lectureId are stable for the life of the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  // --- Poll playback position for the seek bar ---
  useEffect(() => {
    if (!ready) return;
    const id = setInterval(() => {
      const p = playerRef.current;
      if (!p || seekingRef.current) return;
      setCurrent(p.getCurrentTime() || 0);
      const d = p.getDuration();
      if (d && d !== duration) setDuration(d);
    }, 250);
    return () => clearInterval(id);
  }, [ready, duration]);

  // --- STUDENT: accumulate watched seconds and flush to the server ---
  useEffect(() => {
    if (role !== "STUDENT") return;

    const flush = (useBeacon: boolean) => {
      const seconds = pendingSecondsRef.current;
      pendingSecondsRef.current = 0;
      sendPing(lectureId, seconds, useBeacon);
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush(true);
    };
    const onPageHide = () => flush(true);

    const tick = setInterval(() => {
      if (playingRef.current) pendingSecondsRef.current += 1;
    }, 1000);
    const flushTimer = setInterval(() => flush(false), FLUSH_INTERVAL_SEC * 1000);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);

    return () => {
      clearInterval(tick);
      clearInterval(flushTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      flush(false);
    };
  }, [role, lectureId]);

  // --- GUEST: free preview, then pause + sign-in prompt ---
  useEffect(() => {
    if (role !== "GUEST") return;

    guestSecondsRef.current = readGuestSeconds();
    if (guestSecondsRef.current >= GUEST_FREE_SECONDS) {
      gatedRef.current = true;
      setGated(true);
      playerRef.current?.pauseVideo();
      return;
    }

    const tick = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (!playingRef.current) return; // only spend the budget while actually watching
      guestSecondsRef.current += 1;
      try {
        localStorage.setItem(GUEST_STORAGE_KEY, String(guestSecondsRef.current));
      } catch {
        /* ignore */
      }
      if (guestSecondsRef.current >= GUEST_FREE_SECONDS) {
        clearInterval(tick);
        gatedRef.current = true;
        setGated(true);
        playerRef.current?.pauseVideo();
      }
    }, 1000);

    return () => clearInterval(tick);
  }, [role, ready]);

  // --- Fullscreen state tracking ---
  useEffect(() => {
    const onFs = () => setIsFullscreen(document.fullscreenElement === wrapperRef.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const togglePlay = useCallback(() => {
    const p = playerRef.current;
    if (!p || gatedRef.current) return;
    if (playingRef.current) p.pauseVideo();
    else p.playVideo();
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = wrapperRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen().catch(() => {});
    }
  }, []);

  const onSeekInput = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    seekingRef.current = true;
    const v = Number(e.target.value);
    seekValueRef.current = v;
    setCurrent(v);
  }, []);
  const onSeekCommit = useCallback(() => {
    if (!seekingRef.current) return;
    const v = seekValueRef.current;
    playerRef.current?.seekTo(v, true);
    setCurrent(v);
    seekingRef.current = false;
  }, []);

  return (
    <>
      <div
        ref={wrapperRef}
        className="relative aspect-video overflow-hidden rounded-[var(--radius-lg)] bg-black shadow-[var(--shadow-card)]"
      >
        {/* YouTube API renders the iframe inside this host element. */}
        <div ref={hostRef} className="pointer-events-none h-full w-full" />

        {/* Full-surface click shield: toggles play/pause and keeps every click
            off the YouTube surface. Disabled once the guest gate is up so the
            sign-in modal takes over. */}
        <button
          type="button"
          aria-label={playing ? t("lectures.player.pause") : t("lectures.player.play")}
          onClick={togglePlay}
          className="absolute inset-0 z-10 flex items-center justify-center bg-transparent"
        >
          {ready && !playing && !gated && (
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm">
              <Play className="h-8 w-8 translate-x-0.5" aria-hidden="true" />
            </span>
          )}
        </button>

        {/* Our own control bar. */}
        {ready && !gated && (
          <div className="absolute inset-x-0 bottom-0 z-20 flex items-center gap-3 bg-gradient-to-t from-black/80 to-transparent px-3 pb-2 pt-6 text-white">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? t("lectures.player.pause") : t("lectures.player.play")}
              className="shrink-0 rounded-full p-1 hover:bg-white/15"
            >
              {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 translate-x-0.5" />}
            </button>

            <span className="shrink-0 font-mono text-xs tabular-nums">{formatTime(current)}</span>

            <input
              type="range"
              min={0}
              max={duration || 0}
              step="any"
              value={Math.min(current, duration || 0)}
              onChange={onSeekInput}
              onMouseUp={onSeekCommit}
              onTouchEnd={onSeekCommit}
              onKeyUp={onSeekCommit}
              aria-label={t("lectures.player.seek")}
              className="ps-seek h-1 flex-1 cursor-pointer appearance-none rounded-full bg-white/30 accent-[var(--color-primary,#2563eb)]"
            />

            <span className="shrink-0 font-mono text-xs tabular-nums">{formatTime(duration)}</span>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? t("lectures.player.exitFullscreen") : t("lectures.player.fullscreen")}
              className="shrink-0 rounded-full p-1 hover:bg-white/15"
            >
              {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
            </button>
          </div>
        )}

        {!ready && (
          <div className="absolute inset-0 z-0 flex items-center justify-center text-sm text-white/70">
            {t("lectures.player.loading")}
          </div>
        )}
      </div>

      {gated && (
        <SignInGateModal
          title={t("gate.lectureTitle")}
          message={t("gate.lectureMessage")}
          callbackPath={pathname}
        />
      )}
    </>
  );
}
