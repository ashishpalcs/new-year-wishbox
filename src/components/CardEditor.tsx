"use client";

import { memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import "@/app/editor.css";
import { addSticker, change, contrast, finishLine, inkLeft, inkLevel, isReadable, readableInk, readablePen, restart, settle, thin, toCustom, touched, undo, type Placed, type Work } from "@/lib/card-tools";
import { CARD_KEYS, CARDS, DEFAULT_TITLE, FONT_KEYS, FONTS, LIMITS, PAINT_KEYS, PAINTS, PEN_KEYS, PENS, STICKER_KEYS, STICKERS, type Card, type Custom, type Paint, type Pen, type Sticker, type Stroke } from "@/lib/options";
import { CoverArt, coverColors, PenLine } from "./art/CoverArt";
import { Icon } from "./Icon";
import { CardCover, FONT_CLASS, StickerArt } from "./WishCard";

const TOOLS = { colours: "Colours", stickers: "Stickers", draw: "Draw", words: "Words" } as const;
export type Tool = keyof typeof TOOLS;

const customOf = (card: Card) => card.custom ?? toCustom(card);
const Cover = memo(CardCover);
const between = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/** A place on the card, on its 200 by 250 grid. */
type Spot = { x: number; y: number };
const spotOf = (pad: HTMLElement, { clientX, clientY }: { clientX: number; clientY: number }): Spot => {
  const box = pad.getBoundingClientRect();
  return { x: ((clientX - box.left) / box.width) * 200, y: ((clientY - box.top) / box.height) * 250 };
};
/** Keeps sending the moves of this finger here, also when it leaves the card. */
const hold = (e: React.PointerEvent<HTMLElement>) => {
  try {
    e.currentTarget.setPointerCapture(e.pointerId);
  } catch {
    // The finger is already gone. Its lift arrives without this too.
  }
};

/* ---------- Drawing ---------- */

/** `done` is the part of a running line that no longer changes, in pieces. Each piece begins where the one before it ends. */
type Line = { id: number; color: Paint; pen: Pen; done: Stroke[]; tail: number[]; frame: number };
const partsOf = ({ color, pen, done, tail }: Line): Stroke[] => [...done, { color, pen, points: [...tail] }];

/** Takes one finger, pen or mouse at a time. The running line lives here and goes to the card when it is finished. */
function DrawPad({ color, pen, full, onLine }: { color: Paint; pen: Pen; full: boolean; onLine: (line: Stroke) => void }) {
  const [live, setLive] = useState<Stroke[]>([]);
  const line = useRef<Line | null>(null);
  const finish = (id?: number) => {
    const l = line.current;
    if (!l || (id !== undefined && l.id !== id)) return;
    line.current = null;
    cancelAnimationFrame(l.frame);
    setLive([]);
    onLine({ color: l.color, pen: l.pen, points: [...l.done.flatMap((part) => part.points.slice(0, -2)), ...l.tail] });
  };
  const add = ({ x, y }: Spot) => {
    const l = line.current!;
    const [px, py] = [between(x, 0, 200), between(y, 0, 250)];
    if (l.tail.length && Math.hypot(px - l.tail.at(-2)!, py - l.tail.at(-1)!) < 0.8) return;
    l.tail.push(px, py);
    // A long line stays light: only its last piece is drawn anew, and the others keep only the points they need.
    if (l.tail.length >= 128) {
      l.done.push({ color: l.color, pen: l.pen, points: thin(l.tail, 0.35) });
      l.tail = l.tail.slice(-2);
    }
  };

  // A line is kept even when the page changes under the finger.
  const last = useRef(finish);
  useEffect(() => {
    last.current = finish;
  });
  useEffect(() => () => last.current(), []);

  return (
    <div
      className="editor-pad editor-draw"
      role="img"
      aria-label="Your card. Draw on it with a finger, a pen or a mouse."
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (line.current || full || e.button !== 0) return;
        hold(e);
        line.current = { id: e.pointerId, color, pen, done: [], tail: [], frame: 0 };
        add(spotOf(e.currentTarget, e));
        setLive(partsOf(line.current));
      }}
      onPointerMove={(e) => {
        const l = line.current;
        if (l?.id !== e.pointerId) return;
        const steps = e.nativeEvent.getCoalescedEvents?.() ?? [];
        for (const step of steps.length ? steps : [e]) add(spotOf(e.currentTarget, step));
        cancelAnimationFrame(l.frame);
        l.frame = requestAnimationFrame(() => setLive(partsOf(l)));
      }}
      onPointerUp={(e) => finish(e.pointerId)}
      onPointerCancel={(e) => finish(e.pointerId)}
      onLostPointerCapture={(e) => finish(e.pointerId)}
    >
      <svg viewBox="0 0 200 250" preserveAspectRatio="none" aria-hidden="true">
        {live.map((part, i) => (
          <PenLine key={i} stroke={part} />
        ))}
      </svg>
    </div>
  );
}

/* ---------- Stickers ---------- */

type Finger = Spot & { id: number };
type Corner = readonly [right: number, down: number];
/** A sticker in the hand. `from` and `start` are where it and the fingers were when the number of fingers last changed. */
type Grip = { i: number; first: Placed; from: Placed; now: Placed; start: Finger[]; fingers: Finger[]; corner: Corner | null; loose: boolean; moved: boolean };

/** Where the sticker goes: one finger moves it, two turn and resize it. The corner works like a second finger, with the first on the middle. */
function follow({ from, start, fingers, corner, loose }: Grip): Placed {
  if (!corner && fingers.length < 2) return loose ? from : { ...from, x: between(from.x + fingers[0].x - start[0].x, 0, 200), y: between(from.y + fingers[0].y - start[0].y, 0, 250) };
  const [a0, b0] = corner ? [from, start[0]] : start;
  const [a, b] = corner ? [from, fingers[0]] : fingers;
  const size = between(from.size * (Math.hypot(b.x - a.x, b.y - a.y) / (Math.hypot(b0.x - a0.x, b0.y - a0.y) || 1)), 20, 120);
  const by = Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(b0.y - a0.y, b0.x - a0.x);
  const turned = ((((from.turn + (by * 180) / Math.PI) % 360) + 540) % 360) - 180;
  const [cos, sin] = [Math.cos(by) * (size / from.size), Math.sin(by) * (size / from.size)];
  const [dx, dy] = [from.x - a0.x, from.y - a0.y];
  return {
    ...from,
    x: between(a.x + dx * cos - dy * sin, 0, 200),
    y: between(a.y + dx * sin + dy * cos, 0, 250),
    size,
    turn: Math.abs(turned) < 5 ? 0 : turned, // nearly upright becomes upright
  };
}

const CORNERS: Corner[] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
/** The corner for resizing: the lower right one, or another when that lies outside the card. */
function cornerOf({ x, y, size, turn }: Placed): Corner {
  const angle = (turn * Math.PI) / 180;
  const far = Math.max(size / 2, 31);
  const outside = ([right, down]: Corner) => {
    const cx = x + far * (right * Math.cos(angle) - down * Math.sin(angle));
    const cy = y + far * (right * Math.sin(angle) + down * Math.cos(angle));
    return Math.max(8 - cx, cx - 192, 8 - cy, cy - 242, 0);
  };
  return CORNERS.reduce((best, c) => (outside(c) < outside(best) ? c : best));
}

const ARROWS: Record<string, number[]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

function StickerPad({ stickers, picked, onPick, onLift, onPlace, onDone, onRemove }: {
  stickers: Placed[];
  picked: number | null;
  onPick: (i: number | null) => void;
  /** This sticker is in the hand now, so the card is painted without it. */
  onLift: (i: number | null) => void;
  onPlace: (i: number, from: Placed, to: Placed, tag?: string) => void;
  /** The fingers let go of a sticker. */
  onDone: () => void;
  onRemove: (i: number) => void;
}) {
  const [held, setHeld] = useState<{ i: number; now: Placed; corner: Corner } | null>(null);
  const grip = useRef<Grip | null>(null);

  const release = (id: number) => {
    const g = grip.current;
    if (!g?.fingers.some((f) => f.id === id)) return;
    const fingers = g.fingers.filter((f) => f.id !== id);
    if (fingers.length) {
      grip.current = { ...g, from: g.now, start: fingers, fingers };
      return;
    }
    grip.current = null;
    setHeld(null);
    onLift(null);
    if (g.moved) onPlace(g.i, g.first, settle(g.now));
    else if (g.loose) return onPick(null);
    onDone();
  };

  return (
    <div
      className="editor-pad"
      role="group"
      aria-label="Your card and its stickers"
      data-busy={picked !== null}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        const finger = { id: e.pointerId, ...spotOf(e.currentTarget, e) };
        const g = grip.current;
        if (g) {
          if (g.corner || g.fingers.length > 1) return;
          hold(e);
          const fingers = [...g.fingers, finger];
          grip.current = { ...g, from: g.now, start: fingers, fingers };
          return;
        }
        const target = e.target as Element;
        const handle = target.closest<HTMLElement>("[data-i]");
        const i = handle ? Number(handle.dataset.i) : picked;
        const s = i === null ? undefined : stickers[i];
        if (i === null || !s) return;
        hold(e);
        grip.current = { i, first: s, from: s, now: s, start: [finger], fingers: [finger], corner: target.closest(".editor-corner") ? cornerOf(s) : null, loose: !handle, moved: false };
        if (handle) {
          onPick(i);
          handle.focus({ preventScroll: true });
        }
      }}
      onPointerMove={(e) => {
        const g = grip.current;
        const at = g?.fingers.findIndex((f) => f.id === e.pointerId) ?? -1;
        if (!g || at < 0) return;
        g.fingers = g.fingers.map((f, k) => (k === at ? { id: f.id, ...spotOf(e.currentTarget, e) } : f));
        if (!g.moved) {
          // A tap may shake a little.
          const far = Math.hypot(g.fingers[at].x - g.start[at].x, g.fingers[at].y - g.start[at].y);
          if (far < 4 || (g.loose && g.fingers.length < 2)) return;
          g.moved = true;
          onLift(g.i);
        }
        g.now = follow(g);
        setHeld({ i: g.i, now: g.now, corner: g.corner ?? cornerOf(g.now) });
      }}
      onPointerUp={(e) => release(e.pointerId)}
      onPointerCancel={(e) => release(e.pointerId)}
      onLostPointerCapture={(e) => release(e.pointerId)}
    >
      {stickers.map((sticker, i) => {
        const up = held?.i === i ? held : null;
        const s = up?.now ?? sticker;
        const [right, down] = up?.corner ?? cornerOf(s);
        return (
          <div
            key={i}
            data-i={i}
            data-held={!!up}
            data-picked={picked === i}
            className="editor-handle"
            style={{ "--x": s.x, "--y": s.y, "--size": s.size, "--turn": s.turn } as React.CSSProperties}
            role="button"
            tabIndex={0}
            aria-pressed={picked === i}
            aria-label={`${STICKERS[s.type]}, sticker ${i + 1}. Move it with the arrow keys, take it off with Delete.`}
            onFocus={() => picked !== i && onPick(i)}
            onKeyDown={(e) => {
              const way = ARROWS[e.key];
              if (way) {
                e.preventDefault();
                const step = e.shiftKey ? 1 : 5;
                onPlace(i, sticker, settle({ ...sticker, x: sticker.x + way[0] * step, y: sticker.y + way[1] * step }), `move ${i}`);
              } else if (e.key === "Delete" || e.key === "Backspace") {
                e.preventDefault();
                onRemove(i);
              } else if (e.key === "Escape") onPick(null);
            }}
          >
            {up && <StickerArt type={s.type} className="absolute inset-0 m-auto h-[calc(var(--size)*0.5cqw)] w-[calc(var(--size)*0.5cqw)]" />}
            {picked === i && (
              <>
                <span className="editor-frame" />
                <span className="editor-corner" style={{ "--right": right, "--down": down } as React.CSSProperties}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M7 12.5V7h5.5M17 11.5V17h-5.5M7.5 7.5l9 9" transform={right * down < 0 ? "rotate(90 12 12)" : undefined} fill="none" stroke="#1d0709" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Tools ---------- */

function Swatches<T extends Paint | "none">({ label, value, options, onPick }: { label: string; value: T | null; options: T[]; onPick: (paint: T) => void }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">{label}</legend>
      <div className="editor-swatches">
        {options.map((p) => {
          const paint = p === "none" ? null : PAINTS[p as Paint];
          return (
            <label key={p} className="choice min-h-11 justify-center p-0.5" title={paint?.label}>
              <input type="radio" name={name} className="sr-only" aria-label={paint?.label ?? "None"} checked={value === p} onChange={() => onPick(p)} />
              {paint ? (
                <span className="grid aspect-square w-full max-w-9 place-items-center rounded-full border border-cream/40" style={{ background: paint.color, color: contrast(paint.color, "#1d0709") > 4 ? "#1d0709" : "#fff4e0" }}>
                  {value === p && <Icon name="check" />}
                </span>
              ) : (
                <span className="text-sm">None</span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

const Preview = memo(function Preview({ pattern, from, to }: { pattern: Custom["pattern"]; from: string; to: string }) {
  return (
    <svg viewBox="0 0 200 250" className="w-full max-w-16 rounded" style={{ background: `linear-gradient(160deg,${from},${to})` }} aria-hidden="true">
      <CoverArt card={{ design: "gold", sticker: "sparkle", font: "hand", title: "", custom: { bg: "cream", ink: "red", pattern, place: "middle", stickers: [], strokes: [] } }} />
    </svg>
  );
});

/** Moves the page only when this would open out of sight. */
const reveal = (e: HTMLElement | null) => e?.scrollIntoView({ block: "nearest" });

type Edit = (to: Partial<Custom>, tag?: string) => void;

function Colours({ custom, edit, say }: { custom: Custom; edit: Edit; say: (words: string) => void }) {
  const [sure, setSure] = useState(false);
  const name = useId();
  const { from, to } = coverColors({ design: "gold", custom });
  const better = readableInk(custom);
  const paper = (next: Partial<Custom>) => {
    const ink = readableInk({ ...custom, base: null, ...next }, sure);
    edit({ base: null, ...next, ink });
    if (ink !== custom.ink) say(`The lettering is now ${PAINTS[ink].label}, so that it is easy to read.`);
  };
  return (
    <>
      <Swatches label="Paper" value={custom.base ? null : custom.bg} options={PAINT_KEYS} onPick={(bg) => paper({ bg, blend: custom.blend === bg ? null : custom.blend })} />
      <Swatches label="Blend into" value={custom.base ? null : (custom.blend ?? "none")} options={["none", ...PAINT_KEYS.filter((p) => p !== custom.bg)]} onPick={(p) => paper({ blend: p === "none" ? null : p })} />
      <div>
        <Swatches label="Lettering" value={custom.ink} options={PAINT_KEYS} onPick={(ink) => { setSure(false); edit({ ink }); }} />
        <div aria-live="polite">
          {!sure && !isReadable(custom) && better !== custom.ink && (
            <div ref={reveal} className="editor-warning mt-2 rounded-2xl bg-night px-4 py-2 text-center">
              <p>{PAINTS[custom.ink].label} is hard to read on this paper.</p>
              <div className="flex flex-wrap justify-center gap-x-6">
                <button type="button" className="link min-h-11 font-semibold text-gold" onClick={() => edit({ ink: better })}>Use {PAINTS[better].label}</button>
                <button type="button" className="link min-h-11" onClick={() => setSure(true)}>Keep it</button>
              </div>
            </div>
          )}
        </div>
      </div>
      <fieldset>
        <legend className="mb-1 font-semibold">Pattern</legend>
        <div className="editor-tiles">
          {(["none", ...CARD_KEYS] as const).map((p) => (
            <label key={p} className="choice flex-col px-0.5 py-1.5 text-center text-sm leading-tight">
              <input type="radio" name={name} className="sr-only" checked={custom.pattern === p} onChange={() => edit({ pattern: p })} />
              <Preview pattern={p} from={from} to={to} />
              {p === "none" ? "Plain" : CARDS[p].pattern}
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}

function Stickers({ full, chosen, onAdd, onEdit, onRemove }: { full: boolean; chosen?: Placed; onAdd: (type: Sticker) => void; onEdit: (to: Partial<Placed>) => void; onRemove: () => void }) {
  return (
    <>
      <div className="flex min-h-11 items-center justify-center">
        {chosen ? (
          <div className="grid w-full max-w-sm grid-cols-4 gap-1 text-sm">
            <button type="button" className="btn-quiet min-h-11 px-0 py-1" disabled={chosen.size >= 120} onClick={() => onEdit({ size: chosen.size + 12 })}>Bigger</button>
            <button type="button" className="btn-quiet min-h-11 px-0 py-1" disabled={chosen.size <= 20} onClick={() => onEdit({ size: chosen.size - 12 })}>Smaller</button>
            <button type="button" className="btn-quiet min-h-11 px-0 py-1" onClick={() => onEdit({ turn: chosen.turn + 15 })}>Turn</button>
            <button type="button" className="btn-quiet min-h-11 px-0 py-1" onClick={onRemove}>Remove</button>
          </div>
        ) : (
          <p className="text-center text-mist">{full ? "The card is full of stickers." : "Tap one, then drag it into place."}</p>
        )}
      </div>
      <div className="grid grid-cols-5 gap-0.5 sm:grid-cols-8">
        {STICKER_KEYS.map((s) => (
          <button key={s} type="button" className="choice min-h-12 justify-center p-1 disabled:opacity-50" disabled={full} aria-label={`Add ${STICKERS[s]}`} title={STICKERS[s]} onClick={() => onAdd(s)}>
            <StickerArt type={s} className="w-10" />
          </button>
        ))}
      </div>
    </>
  );
}

const SAMPLE = [6, 16, 14, 9, 24, 7, 34, 13, 44, 18, 54, 16, 64, 9, 74, 8];
function Draw({ custom, color, pen, onColor, onPen, onClear }: { custom: Custom; color: Paint; pen: Pen; onColor: (paint: Paint) => void; onPen: (pen: Pen) => void; onClear: () => void }) {
  const name = useId();
  const { from, to } = coverColors({ design: "gold", custom });
  const level = inkLevel(custom);
  return (
    <>
      <div className="flex min-h-11 items-center justify-between gap-3">
        <p aria-live="polite" className={level < 0.25 ? "text-gold" : "text-mist"}>
          {level <= 0 ? "The ink is used up. Undo a line to draw more." : level < 0.25 ? "The ink is running low." : "Draw on the card with your finger."}
        </p>
        {custom.strokes.length > 0 && <button type="button" className="link min-h-11 shrink-0 text-sm" onClick={onClear}>Clear drawing</button>}
      </div>
      <fieldset>
        <legend className="sr-only">Pen</legend>
        <div className="grid grid-cols-3 gap-1">
          {PEN_KEYS.map((p) => (
            <label key={p} className="choice flex-col gap-0.5 p-1 text-sm">
              <input type="radio" name={name} className="sr-only" checked={pen === p} onChange={() => onPen(p)} />
              <svg viewBox="0 0 80 25" className="h-7 w-full max-w-28 rounded-lg" preserveAspectRatio="xMidYMid slice" style={{ background: `linear-gradient(160deg,${from},${to})` }} aria-hidden="true">
                <PenLine stroke={{ color, pen: p, points: SAMPLE }} />
              </svg>
              {PENS[p]}
            </label>
          ))}
        </div>
      </fieldset>
      <Swatches label="Ink" value={color} options={PAINT_KEYS} onPick={onColor} />
    </>
  );
}

const PLACES = { top: ["Top", 5], middle: ["Middle", 12.5], bottom: ["Bottom", 20] } as const;
function Words({ card, custom, onCard, onPlace }: { card: Card; custom: Custom; onCard: (to: Partial<Card>, tag?: string) => void; onPlace: (place: Custom["place"]) => void }) {
  const name = useId();
  return (
    <>
      <label className="block">
        <span className="mb-1 block font-semibold">Words on the cover</span>
        <input
          className="field"
          value={card.title}
          onChange={(e) => onCard({ title: e.target.value }, "title")}
          onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && e.currentTarget.blur()}
          maxLength={LIMITS.title}
          placeholder={DEFAULT_TITLE}
          autoComplete="off"
          enterKeyHint="done"
        />
      </label>
      <fieldset>
        <legend className="mb-1 font-semibold">Lettering style</legend>
        <div className="editor-fonts">
          {FONT_KEYS.map((f) => (
            <label key={f} className={`choice min-h-12 justify-center px-1 text-lg ${FONT_CLASS[f]}`}>
              <input type="radio" name={`${name}f`} className="sr-only" checked={card.font === f} onChange={() => onCard({ font: f })} />
              {FONTS[f]}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1 font-semibold">Place</legend>
        <div className="grid grid-cols-3 gap-1">
          {(Object.keys(PLACES) as Custom["place"][]).map((p) => (
            <label key={p} className="choice min-h-12 flex-col justify-center gap-0.5 px-1 py-1.5 text-sm">
              <input type="radio" name={`${name}p`} className="sr-only" checked={custom.place === p} onChange={() => onPlace(p)} />
              <svg viewBox="0 0 20 25" className="h-6 shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true">
                <rect x="1" y="1" width="18" height="23" rx="2.5" strokeWidth="1.5" opacity=".6" />
                <path d={`M5.5 ${PLACES[p][1]}h9`} strokeWidth="2.5" />
              </svg>
              {PLACES[p][0]}
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}

/* ---------- The editor ---------- */

/** Makes a card your own: colours, stickers, a drawing and words. Every step can be undone. */
export function CardEditor({ work, onWork, onBack, tool, onTool }: { work: Work; onWork: (next: Work) => void; /** Back to the ready-made cards. */ onBack: () => void; tool: Tool; onTool: (tool: Tool) => void }) {
  const { card } = work;
  const custom = useMemo(() => customOf(card), [card]);
  const [picked, setPicked] = useState<number | null>(null);
  const [lifted, setLifted] = useState<number | null>(null);
  const [color, setColor] = useState<Paint | null>(null);
  const [pen, setPen] = useState<Pen>("thick");
  const [said, say] = useState("");
  const stage = useRef<HTMLDivElement>(null);
  const tools = useRef<HTMLDivElement>(null);

  // Two changes can come before the next render, and neither may be lost.
  const latest = useRef(work);
  useLayoutEffect(() => {
    latest.current = work;
  }, [work]);
  const step = (next: (w: Work) => Work) => {
    const w = next(latest.current);
    if (w === latest.current) return;
    latest.current = w;
    onWork(w);
  };
  const edit = (to: Partial<Custom> | ((c: Custom) => Partial<Custom>), tag?: string) =>
    step((w) => {
      const now = customOf(w.card);
      return change(w, { custom: { ...now, ...(typeof to === "function" ? to(now) : to) } }, tag);
    });

  // The start of a newly opened tool must not lie hidden under the card.
  useEffect(() => {
    const over = tools.current!.getBoundingClientRect().top - stage.current!.getBoundingClientRect().bottom;
    if (over < 0) scrollBy({ top: over, behavior: "instant" });
  }, [tool]);

  const show = (next: Tool) => {
    if (next !== "stickers") setPicked(null);
    if (next !== tool) onTool(next);
  };
  const chosen = picked === null ? undefined : custom.stickers[picked];
  const place = (i: number, from: Placed, to: Placed, tag?: string) => {
    const { x, y, size, turn } = to;
    if (x === from.x && y === from.y && size === from.size && turn === from.turn) return;
    step((w) => {
      const now = customOf(w.card);
      // It may have gone in the meantime, when another finger tapped Undo.
      if (now.stickers[i] !== from) return w;
      return change(w, { custom: { ...now, stickers: now.stickers.map((s, k) => (k === i ? to : s)) } }, tag);
    });
  };
  const remove = (i: number) => {
    if (!custom.stickers[i]) return;
    say(`${STICKERS[custom.stickers[i].type]} removed.`);
    setPicked(null);
    edit((c) => ({ stickers: c.stickers.filter((_, k) => k !== i) }));
    stage.current?.focus({ preventScroll: true });
  };
  const back = (to: (w: Work) => Work, words: string) => {
    const count = custom.stickers.length;
    step(to);
    if (customOf(latest.current.card).stickers.length !== count) setPicked(null);
    say(words);
  };

  const shown = useMemo(() => ({ ...card, custom: lifted === null ? custom : { ...custom, stickers: custom.stickers.filter((_, i) => i !== lifted) } }), [card, custom, lifted]);
  const ink = color ?? readablePen(custom);

  return (
    // Enter in a field belongs to the editor and must not send the form around it.
    <div className="editor" onKeyDown={(e) => e.key === "Enter" && e.target instanceof HTMLInputElement && e.preventDefault()}>
      <div ref={stage} className="editor-stage outline-none" tabIndex={-1}>
        <div className="relative z-1 flex items-center justify-between gap-2">
          <button type="button" className="-ml-1.5 flex min-h-11 cursor-pointer items-center gap-0.5 text-sm font-semibold hover:text-gold" onClick={onBack}>
            <Icon name="back" />
            Back to ready cards
          </button>
          <button type="button" className="flex min-h-11 cursor-pointer items-center gap-1 px-1 text-sm font-semibold hover:text-gold disabled:cursor-default disabled:text-cream disabled:opacity-50" disabled={!work.past.length} onClick={() => back(undo, "Undone.")}>
            <Icon name="undo" />
            Undo
          </button>
        </div>
        <div className="wish-card editor-card relative">
          <Cover card={shown} className="h-full" />
          {tool === "draw" ? (
            <DrawPad
              color={ink}
              pen={pen}
              full={inkLeft(custom) === 0}
              onLine={(line) =>
                step((w) => {
                  const now = customOf(w.card);
                  const room = inkLeft(now);
                  return room ? change(w, { custom: { ...now, strokes: [...now.strokes, { ...line, points: finishLine(line.points, room) }] } }) : w;
                })
              }
            />
          ) : (
            <StickerPad
              stickers={custom.stickers}
              picked={picked}
              onPick={setPicked}
              onLift={setLifted}
              onPlace={place}
              onDone={() => show("stickers")}
              onRemove={remove}
            />
          )}
        </div>
        <div role="group" aria-label="Card tools" className="relative z-1 mt-2 grid grid-cols-4 gap-0.5 rounded-full bg-night p-0.5">
          {(Object.keys(TOOLS) as Tool[]).map((t) => (
            <button key={t} type="button" aria-pressed={tool === t} className={`min-h-11 cursor-pointer rounded-full text-sm font-semibold transition-colors ${tool === t ? "bg-cream text-night" : "text-cream hover:bg-dusk"}`} onClick={() => show(t)}>
              {TOOLS[t]}
            </button>
          ))}
        </div>
      </div>

      <div ref={tools} className="editor-tools space-y-3 pt-2">
        {tool === "colours" && <Colours custom={custom} edit={edit} say={say} />}
        {tool === "stickers" && (
          <Stickers
            full={custom.stickers.length >= LIMITS.stickers}
            chosen={chosen}
            onAdd={(type) => {
              setPicked(custom.stickers.length);
              edit((c) => (c.stickers.length < LIMITS.stickers ? { stickers: addSticker(c.stickers, type) } : {}));
              say(`${STICKERS[type]} added.`);
            }}
            onEdit={(to) => chosen && place(picked!, chosen, settle({ ...chosen, ...to }))}
            onRemove={() => remove(picked!)}
          />
        )}
        {tool === "draw" && <Draw custom={custom} color={ink} pen={pen} onColor={setColor} onPen={setPen} onClear={() => edit({ strokes: [] })} />}
        {tool === "words" && (
          <Words
            card={card}
            custom={custom}
            onCard={(to, tag) => step((w) => change(w, to, tag))}
            onPlace={(p) => edit((c) => ({ place: p, ink: isReadable(c) ? readableInk({ ...c, place: p }) : c.ink }))}
          />
        )}
        <div className="text-center">
          <button type="button" className="link min-h-11 px-3 text-mist disabled:cursor-default disabled:opacity-50" disabled={!touched(work)} onClick={() => back(restart, "The card is as it was at the start. Undo brings your work back.")}>
            Start again
          </button>
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
    </div>
  );
}
