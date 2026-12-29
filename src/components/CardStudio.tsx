"use client";

import { memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { begin, MOODS, surprise, toCustom, touched, type Work } from "@/lib/card-tools";
import { music } from "@/lib/music";
import type { Card } from "@/lib/options";
import { READY, type ReadyCard } from "@/lib/ready-cards";
import { isOwnTune, songByKey, SONGS } from "@/lib/songs";
import { CardEditor, type Tool } from "./CardEditor";
import { Icon } from "./Icon";
import { MusicButton } from "./MusicPlayer";
import { TuneMaker } from "./TuneMaker";
import { CardCover } from "./WishCard";

/* ---------- What the studio remembers ---------- */

/** A card that is not ready-made. `from` is the ready-made one it was copied from, or empty when that is not known. Surprises have none. */
type Own = { id: string; work: Work; from?: string };
type Studio = {
  /** The card on show: a place in READY, or the id of one of your own. */
  pick: string;
  own: Own[];
  /** Words and song chosen by hand. They stay while other cards are tried. */
  words: string | null;
  song: string | null;
  tune: string;
  tuning: boolean;
  songsOpen: boolean;
  editing: boolean;
  tool: Tool;
};

const WRITTEN_FOR_YOU = new Set([...READY.map((r) => r.title), ...MOODS.flatMap((m) => m.titles.map(([title]) => title))]);
const typed = (title: string) => (title.trim() && !WRITTEN_FOR_YOU.has(title) ? title : null);

/** The studio around a card from a saved draft, or around the first one. */
function around(card: Card): Studio {
  const { song, title } = card;
  const calm = { tune: isOwnTune(song) ? song : "", tuning: isOwnTune(song), songsOpen: false, editing: false, tool: "colours" as const };
  const at = card.custom ? -1 : READY.findIndex((r) => r.design === card.design && r.sticker === card.sticker && r.font === card.font);
  if (at >= 0) return { ...calm, pick: String(at), own: [], words: title === READY[at].title ? null : title, song: song === READY[at].song ? null : song };
  const usual = READY.some((r) => r.design === card.design && r.song === song);
  return { ...calm, pick: "own1", own: [{ id: "own1", work: begin({ ...card, custom: toCustom(card) }), from: "" }], words: typed(title), song: usual ? null : song };
}

// Kept beside the card itself, so that leaving this step and coming back loses nothing.
const kept = new WeakMap<Card, Studio>();
function studioOf(card: Card) {
  const known = kept.get(card);
  if (known) return known;
  const found = around(card);
  kept.set(card, found);
  return found;
}
const readyCard = ({ design, sticker, font, title, song }: ReadyCard, words: string | null): Card => ({ design, sticker, font, title: words ?? title, song, custom: null });
/** The card that is on show. */
function shown({ pick, own, words, song }: Studio): Card {
  const card = own.find((o) => o.id === pick)?.work.card ?? readyCard(READY[Number(pick)] ?? READY[0], words);
  return { ...card, song: song ?? card.song };
}
const newId = (own: Own[]) => `own${1 + Math.max(0, ...own.map((o) => Number(o.id.slice(3))))}`;

/* ---------- The row of cards ---------- */

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A small cover to tap. It is drawn once, so the row only slides while it scrolls. */
const Tile = memo(function Tile({ group, value, label, checked, card, badge }: { group: string; value: string; label: string; checked: boolean; card: Card; badge?: "pen" | "shuffle" }) {
  return (
    <label className="choice w-26 shrink-0 snap-start p-1.5">
      <input type="radio" name={group} value={value} checked={checked} readOnly className="sr-only" aria-label={label} />
      <span className="wish-card w-full">
        <CardCover card={card} className="h-full" />
      </span>
      {badge && (
        <span className="absolute right-0.5 top-0.5 flex size-7 items-center justify-center rounded-full bg-gold text-night">
          <Icon name={badge} className="size-4" />
        </span>
      )}
    </label>
  );
});

function Row({ pick, own, words, onPick }: { pick: string; own: Own[]; words: string | null; onPick: (value: string) => void }) {
  const row = useRef<HTMLDivElement>(null);
  const settled = useRef(false);
  const group = useId();
  const ready = useMemo(() => READY.map((r) => readyCard(r, words)), [words]);

  // The chosen card is always in sight. Only the row moves, never the page.
  useLayoutEffect(() => {
    const box = row.current;
    const tile = box?.querySelector("input:checked")?.parentElement;
    if (!box || !tile) return;
    const left = tile.offsetLeft - box.offsetLeft;
    const hidden = left < box.scrollLeft || left + tile.offsetWidth > box.scrollLeft + box.clientWidth;
    if (hidden) box.scrollTo({ left: left - (box.clientWidth - tile.offsetWidth) / 2, behavior: settled.current && !calm() ? "smooth" : "instant" });
    settled.current = true;
  }, [pick]);

  return (
    <div ref={row} role="radiogroup" aria-label="Cards" onChange={(e) => onPick((e.target as HTMLInputElement).value)} className="-mx-5 flex snap-x scroll-px-5 gap-0.5 overflow-x-auto overscroll-x-contain px-5 py-1 [scrollbar-color:var(--color-line)_transparent] [scrollbar-width:thin]">
      {own.map(({ id, work, from }) => {
        const yours = from !== undefined || touched(work);
        return <Tile key={id} group={group} value={id} label={`${yours ? "Your card" : "Surprise card"}: ${work.card.title}`} checked={pick === id} card={work.card} badge={yours ? "pen" : "shuffle"} />;
      })}
      {ready.map((card, i) => (
        <Tile key={i} group={group} value={String(i)} label={READY[i].name} checked={pick === String(i)} card={card} />
      ))}
    </div>
  );
}

/* ---------- The song ---------- */

function Songs({ song, tune, tuning, open, onOpen, onPick, onTune }: { song: string; tune: string; tuning: boolean; open: boolean; onOpen: (open: boolean) => void; onPick: (key: string) => void; onTune: (key: string) => void }) {
  const id = useId();
  const { muted } = useSyncExternalStore(music.subscribe, music.get, music.getServer);
  const hear = (key: string) => {
    try {
      music.play(key, { preview: true });
    } catch {
      // Choosing a song works without sound too.
    }
  };
  const line = (key: string, title: string, icon: "play" | "close" | "music", checked: boolean, pick: () => void) => (
    <label key={key} className={`choice min-h-12 px-2 leading-tight ${key === "own" ? "col-span-full" : ""}`}>
      {/* A click comes with every choice, by keyboard too, and once more when the same song is tapped again. */}
      <input type="radio" name={id} className="sr-only" checked={checked} onChange={pick} onClick={() => key !== "own" && hear(key)} />
      <Icon name={icon} className="text-gold" />
      {title}
    </label>
  );
  return (
    <div className="@container rounded-2xl border border-line/60">
      <button type="button" aria-expanded={open} aria-controls={id} className="flex min-h-12 w-full cursor-pointer items-center gap-2 rounded-2xl px-3.5 py-1.5 text-left transition-colors hover:bg-dusk" onClick={() => onOpen(!open)}>
        <Icon name="music" className="text-gold" />
        <span className="min-w-0 flex-1">
          Song: <span className="font-semibold">{songByKey(song)?.title ?? "No song"}</span>
        </span>
        <span className="text-mist underline decoration-line underline-offset-4">{open ? "Done" : "Change"}</span>
      </button>
      {open && (
        <div id={id} className="px-1.5 pb-1.5">
          {muted && (
            <p className="flex items-center justify-between gap-2 px-2.5 text-mist">
              The sound is off.
              <MusicButton />
            </p>
          )}
          <div role="radiogroup" aria-label="Song" className="grid gap-0.5 @min-[18rem]:grid-cols-2">
            {SONGS.map((s) => line(s.key, s.title, "play", !tuning && song === s.key, () => onPick(s.key)))}
            {line("none", "No song", "close", !tuning && song === "none", () => onPick("none"))}
            {line("own", "Make your own tune", "music", tuning, () => onTune(tune))}
          </div>
          {tuning && (
            <div className="px-1.5 pb-1.5 pt-3">
              <TuneMaker value={tune} onChange={onTune} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- The studio ---------- */

/** Choosing a ready-made card, or making one, with its song. */
export function CardStudio({ card, onChange, onReady }: { card: Card; onChange: (card: Card) => void; /** A ready-made card was picked; it brings a wish. */ onReady?: (message: string) => void }) {
  const studio = studioOf(card);
  const { pick, own, words, editing, tool } = studio;
  const mine = own.find((o) => o.id === pick);
  const [turned, setTurned] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const editor = useRef<HTMLDivElement>(null);
  const makeMine = useRef<HTMLButtonElement>(null);
  const was = useRef(editing);

  /** Everything the studio knows goes with the card, so each change hands over a card that belongs to it. */
  const set = (change: Partial<Studio>) => {
    const next = { ...studio, ...change };
    const nextCard = shown(next);
    kept.set(nextCard, next);
    onChange(nextCard);
  };

  // The editor opens in the same place. Neither the eye nor the keyboard should lose it.
  useEffect(() => {
    if (was.current === editing) return;
    was.current = editing;
    (editing ? editor : makeMine).current?.focus({ preventScroll: true });
    root.current?.scrollIntoView({ block: "start", behavior: calm() ? "instant" : "smooth" });
  }, [editing]);

  const choose = (value: string) => {
    setTurned(true);
    set({ pick: value });
    const ready = READY[Number(value)];
    if (ready) onReady?.(ready.message);
  };
  const makeItMine = () => {
    setTurned(false);
    if (mine) return set({ editing: true });
    const id = newId(own);
    set({ editing: true, pick: id, own: [{ id, from: pick, work: begin({ ...card, custom: toCustom(card) }) }, ...own] });
  };
  const surpriseMe = () => {
    let next = surprise();
    if (next.design === card.design) next = surprise();
    const id = newId(own);
    setTurned(true);
    // The latest few surprises stay in the row, and every card that was worked on.
    const worth = own.filter((o, i) => i < 3 || touched(o.work));
    set({ pick: id, own: [{ id, work: begin({ ...next, title: words ?? next.title }) }, ...worth] });
  };
  const onWork = (work: Work) => {
    if (!mine) return;
    const { title } = work.card;
    const first = work.start.title;
    const renamed = title !== mine.work.card.title && { words: title.trim() && title !== first ? title : typed(first) };
    set({ own: own.map((o) => (o === mine ? { ...o, work } : o)), ...renamed });
  };
  const onBack = () => {
    // A copy that nobody changed is still the ready-made card.
    if (mine?.from && !touched(mine.work)) set({ editing: false, pick: mine.from, own: own.filter((o) => o !== mine) });
    else set({ editing: false });
  };

  return (
    <div ref={root} className="scroll-mt-18 space-y-3.5">
      {editing && mine ? (
        <div ref={editor} tabIndex={-1} role="group" aria-label="Your card" className="outline-none">
          <CardEditor work={mine.work} onWork={onWork} onBack={onBack} tool={tool} onTool={(next) => set({ tool: next })} />
        </div>
      ) : (
        <>
          <div aria-live="polite" className="mx-auto w-[max(9rem,min(15rem,30svh))]">
            <div key={pick} className={`wish-card ${turned ? "card-turn" : ""}`}>
              <CardCover card={card} className="h-full" shine={turned} />
            </div>
          </div>
          <Row pick={pick} own={own} words={words} onPick={choose} />
          <div className="@container">
            <div className="grid grid-cols-2 gap-2">
              <button ref={makeMine} type="button" className="btn-quiet gap-1.5 whitespace-nowrap px-1" onClick={makeItMine}>
                <Icon name="pen" className="@max-[17rem]:hidden" />
                Make it mine
              </button>
              <button type="button" className="btn-quiet gap-1.5 whitespace-nowrap px-1" onClick={surpriseMe}>
                <Icon name="shuffle" className="@max-[17rem]:hidden" />
                Surprise me
              </button>
            </div>
          </div>
        </>
      )}
      <Songs
        song={card.song}
        tune={studio.tune}
        tuning={studio.tuning}
        open={studio.songsOpen}
        onOpen={(songsOpen) => set({ songsOpen })}
        onPick={(song) => set({ song, tuning: false })}
        onTune={(tune) => set({ tuning: true, tune, ...(tune && { song: tune }) })}
      />
    </div>
  );
}
