"use client";

import { useRef, useState } from "react";
import { Chips } from "@/components/Chips";
import { CardCover, FONT_CLASS, StickerArt } from "@/components/WishCard";
import { CARD_KEYS, CARDS, DEFAULT_TITLE, FONT_KEYS, FONTS, LIMITS, PAINT_KEYS, PAINTS, STICKER_KEYS, STICKERS, type Card, type Custom, type Paint, type Sticker } from "@/lib/options";

const clamp = (n: number, low: number, high: number) => Math.round(Math.min(high, Math.max(low, n)));
const TOOLS = { stickers: "Stickers", draw: "Draw", look: "Colours", words: "Words" } as const;

function Paints({ label, value, onPick }: { label: string; value: Paint; onPick: (p: Paint) => void }) {
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">{label}</legend>
      <div className="grid grid-cols-9 gap-0.5">
        {PAINT_KEYS.map((p) => (
          <label key={p} className="choice justify-center p-1" title={PAINTS[p].label}>
            <input type="radio" name={label} className="sr-only" aria-label={PAINTS[p].label} checked={value === p} onChange={() => onPick(p)} />
            <span className="aspect-square w-full max-w-8 rounded-full border border-cream/40" style={{ background: PAINTS[p].color }} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Build a card cover from nothing: colours, pattern, stickers, words and drawing. */
export function CardEditor({ card, custom, onChange }: { card: Card; custom: Custom; onChange: (change: Partial<Card>) => void }) {
  const surface = useRef<SVGSVGElement>(null);
  const [tool, setTool] = useState<keyof typeof TOOLS>("stickers");
  const [pen, setPen] = useState<Paint>("gold");
  const [picked, setPicked] = useState<number | null>(null);
  const held = useRef<{ dx: number; dy: number } | null>(null);
  const drawing = useRef(false);

  const set = (change: Partial<Custom>) => onChange({ custom: { ...custom, ...change } });
  const at = (e: React.PointerEvent) => {
    const box = surface.current!.getBoundingClientRect();
    return { x: ((e.clientX - box.left) / box.width) * 200, y: ((e.clientY - box.top) / box.height) * 250 };
  };
  const points = custom.strokes.reduce((n, s) => n + s.points.length, 0);
  const inkLeft = custom.strokes.length < LIMITS.strokes && points < LIMITS.points - 2;

  const add = (type: Sticker) => {
    if (custom.stickers.length >= LIMITS.stickers) return;
    const n = custom.stickers.length;
    set({ stickers: [...custom.stickers, { type, x: 40 + ((n * 60) % 180), y: n % 2 ? 205 : 50, size: 48, turn: 0 }] });
    setPicked(n);
  };
  const edit = (i: number, change: Partial<Custom["stickers"][number]>) => {
    const next = { ...custom.stickers[i], ...change };
    next.x = clamp(next.x, 0, 200);
    next.y = clamp(next.y, 0, 250);
    next.size = clamp(next.size, 20, 120);
    next.turn = ((next.turn + 540) % 360) - 180;
    set({ stickers: custom.stickers.map((s, k) => (k === i ? next : s)) });
  };
  const chosen = picked !== null ? custom.stickers[picked] : undefined;
  const remove = () => {
    set({ stickers: custom.stickers.filter((_, k) => k !== picked) });
    setPicked(null);
  };

  return (
    <div className="space-y-5">
      <div className="wish-card relative mx-auto w-64" data-open="false">
        <CardCover card={{ ...card, title: card.title.trim() || DEFAULT_TITLE, custom }} className="h-full" />
        <svg
          ref={surface}
          viewBox="0 0 200 250"
          preserveAspectRatio="none"
          role="group"
          aria-label="Your card"
          className="absolute inset-0 size-full"
          style={{ touchAction: tool === "draw" ? "none" : "auto", cursor: tool === "draw" ? "crosshair" : "default" }}
          onPointerDown={(e) => {
            if (tool !== "draw") return setPicked(null);
            if (!inkLeft) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drawing.current = true;
            const p = at(e);
            const x = clamp(p.x, 0, 200);
            const y = clamp(p.y, 0, 250);
            set({ strokes: [...custom.strokes, { color: pen, points: [x, y, x, y] }] });
          }}
          onPointerMove={(e) => {
            if (!drawing.current || !inkLeft) return;
            const p = at(e);
            const x = clamp(p.x, 0, 200);
            const y = clamp(p.y, 0, 250);
            const last = custom.strokes.at(-1);
            if (!last || Math.hypot(last.points.at(-2)! - x, last.points.at(-1)! - y) < 2) return;
            set({ strokes: [...custom.strokes.slice(0, -1), { ...last, points: [...last.points, x, y] }] });
          }}
          onPointerUp={() => (drawing.current = false)}
          onPointerCancel={() => (drawing.current = false)}
        >
          {tool !== "draw" &&
            custom.stickers.map((s, i) => (
              <rect
                key={i}
                x={s.x - s.size / 2}
                y={s.y - s.size / 2}
                width={s.size}
                height={s.size}
                rx="6"
                transform={`rotate(${s.turn} ${s.x} ${s.y})`}
                fill="transparent"
                stroke={picked === i ? "#f6c453" : "transparent"}
                strokeWidth="1.5"
                strokeDasharray="4 3"
                style={{ touchAction: "none", cursor: "grab" }}
                tabIndex={0}
                role="button"
                aria-label={`${STICKERS[s.type]} sticker ${i + 1}. Use the arrow keys to move it.`}
                onFocus={() => setPicked(i)}
                onKeyDown={(e) => {
                  const by = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key];
                  if (by) {
                    e.preventDefault();
                    edit(i, { x: s.x + by[0], y: s.y + by[1] });
                  } else if (e.key === "Delete") {
                    setPicked(null);
                    set({ stickers: custom.stickers.filter((_, k) => k !== i) });
                  }
                }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const p = at(e);
                  held.current = { dx: s.x - p.x, dy: s.y - p.y };
                  setPicked(i);
                }}
                onPointerMove={(e) => {
                  if (!held.current || picked !== i) return;
                  const p = at(e);
                  edit(i, { x: p.x + held.current.dx, y: p.y + held.current.dy });
                }}
                onPointerUp={() => (held.current = null)}
                onPointerCancel={() => (held.current = null)}
              />
            ))}
        </svg>
      </div>

      <div className="grid grid-cols-4 gap-1" role="group" aria-label="Card tools">
        {(Object.keys(TOOLS) as (keyof typeof TOOLS)[]).map((t) => (
          <button key={t} type="button" aria-pressed={tool === t} className={`min-h-11 cursor-pointer rounded-full text-sm font-semibold ${tool === t ? "bg-cream text-night" : "text-cream hover:bg-dusk"}`} onClick={() => { setTool(t); setPicked(null); }}>
            {TOOLS[t]}
          </button>
        ))}
      </div>

      <div className="min-h-44 space-y-4">
        {tool === "stickers" && (
          <>
            <div className="grid grid-cols-6 gap-1">
              {STICKER_KEYS.map((s) => (
                <button key={s} type="button" className="choice justify-center p-1.5" aria-label={`Add ${STICKERS[s]}`} onClick={() => add(s)}>
                  <StickerArt type={s} className="w-9" />
                </button>
              ))}
            </div>
            {chosen && picked !== null ? (
              <div className="grid grid-cols-4 gap-1.5">
                <button type="button" className="btn-quiet min-h-11 px-1 py-1" onClick={() => edit(picked, { size: chosen.size + 12 })}>Bigger</button>
                <button type="button" className="btn-quiet min-h-11 px-1 py-1" onClick={() => edit(picked, { size: chosen.size - 12 })}>Smaller</button>
                <button type="button" className="btn-quiet min-h-11 px-1 py-1" onClick={() => edit(picked, { turn: chosen.turn + 15 })}>Turn</button>
                <button type="button" className="btn-quiet min-h-11 px-1 py-1" onClick={remove}>Remove</button>
              </div>
            ) : (
              <p className="text-center text-mist">
                {custom.stickers.length >= LIMITS.stickers ? "The card is full of stickers." : "Tap a sticker to add it, then drag it into place."}
              </p>
            )}
          </>
        )}
        {tool === "draw" && (
          <>
            <Paints label="Pen" value={pen} onPick={setPen} />
            <p className="text-center text-mist">{inkLeft ? "Draw on the card with your finger." : "No ink left. Undo a line to draw more."}</p>
            <div className="flex justify-center gap-2">
              <button type="button" className="btn-quiet min-h-11 py-1" disabled={!custom.strokes.length} onClick={() => set({ strokes: custom.strokes.slice(0, -1) })}>Undo</button>
              <button type="button" className="btn-quiet min-h-11 py-1" disabled={!custom.strokes.length} onClick={() => set({ strokes: [] })}>Clear drawing</button>
            </div>
          </>
        )}
        {tool === "look" && (
          <>
            <Paints label="Card" value={custom.bg} onPick={(bg) => set({ bg })} />
            <Paints label="Lettering colour" value={custom.ink} onPick={(ink) => set({ ink })} />
            <Chips label="Pattern" value={custom.pattern} options={[["none", "Plain"], ...CARD_KEYS.map((k): [Custom["pattern"], string] => [k, CARDS[k].pattern])]} onPick={(pattern) => set({ pattern })} />
          </>
        )}
        {tool === "words" && (
          <>
            <label className="block">
              <span className="mb-1 block font-semibold">Words on the cover</span>
              <input className="field" value={card.title} onChange={(e) => onChange({ title: e.target.value })} maxLength={LIMITS.title} placeholder={DEFAULT_TITLE} />
            </label>
            <div className="grid grid-cols-3 gap-1">
              {FONT_KEYS.map((f) => (
                <label key={f} className={`choice min-h-12 justify-center px-1 ${FONT_CLASS[f]}`}>
                  <input type="radio" name="font" className="sr-only" checked={card.font === f} onChange={() => onChange({ font: f })} />
                  {FONTS[f]}
                </label>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(["top", "middle", "bottom"] as const).map((p) => (
                <label key={p} className="choice min-h-11 justify-center px-1 capitalize">
                  <input type="radio" name="place" className="sr-only" checked={custom.place === p} onChange={() => set({ place: p })} />
                  {p}
                </label>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
