"use client";

import { useEffect, useSyncExternalStore } from "react";
import { music } from "@/lib/music";

const useMusic = () => useSyncExternalStore(music.subscribe, music.get, music.getServer);

/** Turns the music on or off. The same one is used in the page header and inside dialogs. */
export function MusicButton({ className = "" }: { className?: string }) {
  const { title, playing, muted } = useMusic();
  const song = title && `, ${title}`;
  return (
    <button type="button" data-music className={`icon-btn ${playing ? "text-gold" : ""} ${className}`} onClick={music.toggle} aria-label={playing ? `Turn music off${song}` : `Turn music on${song}`}>
      {playing ? (
        <span className="bars" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
      ) : (
        <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
          <path d="M9 5 20 3v13a3.2 3.2 0 1 1-2-3V7.5l-7 1.3V18a3.2 3.2 0 1 1-2-3Z" fill="currentColor" opacity={muted ? 0.6 : 1} />
          {muted && <path d="M3.5 3.5l17 17" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />}
        </svg>
      )}
    </button>
  );
}

/** Plays another greeting song on every visit. It lives in the header, so it carries on from page to page. */
export function MusicPlayer() {
  const { title, playing } = useMusic();

  useEffect(() => {
    music.start();
    // Browsers stay silent until the first tap, and iPhones fall silent again after a call.
    const events = ["click", "touchend", "keydown"] as const;
    const tap = (e: Event) => {
      if (!(e.target instanceof Element && e.target.closest("[data-music]"))) music.wake();
    };
    const visible = () => music.hidden(document.hidden);
    events.forEach((n) => document.addEventListener(n, tap));
    document.addEventListener("visibilitychange", visible);
    return () => {
      events.forEach((n) => document.removeEventListener(n, tap));
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);

  return (
    <div className="relative">
      {playing && title && (
        <span key={title} className="song-title" aria-hidden="true">
          {title}
        </span>
      )}
      <MusicButton />
    </div>
  );
}
