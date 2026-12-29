"use client";

import { useEffect, useSyncExternalStore } from "react";
import { music } from "@/lib/music";

/** Plays a different greeting song on each visit. Lives in the layout, so it carries on between pages. */
export function MusicPlayer() {
  const { title, playing, muted } = useSyncExternalStore(music.subscribe, music.get, music.getServer);

  useEffect(() => {
    void music.start();
    // Most browsers stay silent until the first tap or key press.
    const events = ["click", "touchend", "keydown"] as const;
    const first = (e: Event) => {
      if (e.target instanceof Element && e.target.closest("[data-music]")) return;
      if (!music.get().playing && !music.get().muted) void music.start();
      if (music.get().playing || music.get().muted) off();
    };
    const off = () => events.forEach((n) => document.removeEventListener(n, first));
    events.forEach((n) => document.addEventListener(n, first));
    const visible = () => music.hidden(document.hidden);
    document.addEventListener("visibilitychange", visible);
    return () => {
      off();
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);

  return (
    <div data-music className="fixed bottom-3 right-3 z-30 flex items-center rounded-full border border-gold/60 bg-night/90 text-gold shadow-lg shadow-night">
      <button type="button" className="flex min-h-12 min-w-12 cursor-pointer items-center justify-center gap-2.5 rounded-full px-3.5" onClick={music.toggle} aria-label={playing ? "Turn music off" : "Turn music on"}>
        {playing ? (
          <>
            <span className="bars" data-playing aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <span key={title} className="song-title">{title}</span>
          </>
        ) : (
          <svg viewBox="0 0 24 24" className={`w-5 ${muted ? "opacity-60" : ""}`} fill="currentColor" aria-hidden="true">
            <path d="M9 5 20 3v13a3.2 3.2 0 1 1-2-3V7.5l-7 1.3V18a3.2 3.2 0 1 1-2-3Z" />
            {muted && <path d="M3 3l18 18" stroke="currentColor" strokeWidth="2" />}
          </svg>
        )}
      </button>
      {playing && (
        <button type="button" className="flex size-12 cursor-pointer items-center justify-center rounded-full" onClick={music.next} aria-label="Next song">
          <svg viewBox="0 0 24 24" className="w-5" fill="currentColor" aria-hidden="true">
            <path d="M5 5v14l10-7ZM16 5h3v14h-3Z" />
          </svg>
        </button>
      )}
    </div>
  );
}

/** Placeholder: the music builder writes this. */
export function MusicButton({ className = "" }: { className?: string }) {
  return <button type="button" data-music className={`icon-btn ${className}`} aria-label="Turn music on or off" onClick={music.toggle} />;
}
