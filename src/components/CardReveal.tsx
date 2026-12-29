"use client";

import { useEffect, useRef, useState } from "react";
import { music } from "@/lib/music";
import type { Card } from "@/lib/options";
import { Icon } from "./Icon";
import { PhotoPrint } from "./PhotoPrint";
import { VoicePlayer } from "./VoicePlayer";
import { PromiseTicket, WishCard } from "./WishCard";

export type Revealed = {
  card: Card;
  message: string;
  senderName: string | null;
  promise: string | null;
  /** An address, or the file itself while a card is still being made. */
  photo: string | Uint8Array<ArrayBuffer> | null;
  voice: string | Uint8Array<ArrayBuffer> | null;
};
export const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A card as its reader meets it: the cover for a moment, then the wish, then what
 * came with it. Its song starts as it opens, unless the page has `started` it.
 */
export function CardReveal({ wish, to, hold = 1800, preview, started }: { wish: Revealed; to?: string; hold?: number; preview?: boolean; started?: boolean }) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const below = useRef<HTMLDivElement>(null);
  const { song } = wish.card;

  useEffect(() => {
    const t = setTimeout(() => setOpen(true), isStill() ? 0 : hold);
    return () => clearTimeout(t);
  }, [hold]);
  useEffect(() => {
    if (open && !started) music.play(song);
  }, [open, song, started]);

  const sender = wish.senderName ?? "Someone";
  const extras = [wish.photo && "photo", wish.voice && "voice", wish.promise && "promise"].filter((x) => typeof x === "string").join(", ").replace(/, (\w+)$/, " and $1");
  const many = extras.includes(" and ");
  const hinting = open && !!extras && !seen;
  useEffect(() => {
    if (!hinting || !below.current || !("IntersectionObserver" in window)) return;
    const watch = new IntersectionObserver(([e]) => e.isIntersecting && e.intersectionRatio >= 0.35 && setSeen(true), { threshold: [0.35, 0.5] });
    watch.observe(below.current.children[many ? 1 : 0]); // the first of them, below the line that names them all
    return () => watch.disconnect();
  }, [hinting, many]);
  return (
    <div className="reveal mx-auto w-full max-w-88" data-open={open}>
      <div className="reveal-card relative">
        <WishCard card={wish.card} open={open} to={to} message={wish.message} from={wish.senderName ? `From ${wish.senderName}` : "Anonymous"} preview={preview} />
        {!open && <button type="button" className="absolute inset-0 cursor-pointer" aria-label="Open the card" onClick={() => setOpen(true)} />}
      </div>
      {hinting && (
        <div className="reveal-more">
          <button
            type="button"
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-gold bg-night px-4 font-semibold text-gold"
            onClick={() => {
              below.current?.focus({ preventScroll: true });
              below.current?.scrollIntoView({ behavior: isStill() ? "auto" : "smooth", block: "start" });
            }}
          >
            {extras[0].toUpperCase() + extras.slice(1)} below
            <Icon name="next" className="rotate-90" />
          </button>
        </div>
      )}
      {extras && open && (
        <div ref={below} tabIndex={-1} className="reveal-extras mt-5 scroll-mt-16 space-y-5 outline-none">
          {many && <p className="text-center text-mist">With a {extras}</p>}
          {wish.voice && <VoicePlayer source={wish.voice} label={`Voice wish from ${sender}`} />}
          <div className="flex flex-wrap items-center justify-center gap-5">
            {wish.photo && <PhotoPrint source={wish.photo} alt={`Photo from ${sender}`} className="w-44" />}
            {wish.promise && <PromiseTicket text={wish.promise} from={sender} className="max-w-64" />}
          </div>
        </div>
      )}
    </div>
  );
}
