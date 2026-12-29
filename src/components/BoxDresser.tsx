"use client";

import { useId, useState } from "react";
import { THEME_KEYS, THEMES, TOPPER_KEYS, TOPPERS, WRAP_KEYS, WRAPS, type Look } from "@/lib/options";
import { BoxArt } from "./BoxArt";
import { Icon } from "./Icon";
import { Segments } from "./Segments";

const PARTS = {
  theme: { label: "Colour", options: THEME_KEYS.map((k) => ({ look: { theme: k }, label: THEMES[k].label })) },
  wrap: { label: "Paper", options: WRAP_KEYS.map((k) => ({ look: { wrap: k }, label: WRAPS[k] })) },
  topper: { label: "Top", options: TOPPER_KEYS.map((k) => ({ look: { topper: k }, label: TOPPERS[k] })) },
};
type Part = keyof typeof PARTS;
const pick = <T,>(list: readonly T[], not: T) => list.filter((x) => x !== not)[Math.floor(Math.random() * (list.length - 1))];

/** Colour, paper and top of a wish box. The box itself is shown by the page, right above. */
export function BoxDresser({ look, onChange }: { look: Look; onChange: (look: Look) => void }) {
  const [part, setPart] = useState<Part>("theme");
  const group = useId();
  return (
    <div>
      <div className="flex items-center gap-2">
        <Segments label="Dress your box" value={part} options={(Object.keys(PARTS) as Part[]).map((p) => [p, PARTS[p].label])} onPick={setPart} className="flex-1" />
        <button type="button" className="icon-btn bg-night" aria-label="Surprise me" title="Surprise me" onClick={() => onChange({ theme: pick(THEME_KEYS, look.theme), wrap: pick(WRAP_KEYS, look.wrap), topper: pick(TOPPER_KEYS, look.topper) })}>
          <Icon name="shuffle" />
        </button>
      </div>
      <fieldset className="mt-3 min-h-41">
        <legend className="sr-only">{PARTS[part].label}</legend>
        <div className="grid grid-cols-4 gap-1">
          {PARTS[part].options.map(({ look: change, label }) => {
            const value = Object.values(change)[0];
            return (
              <label key={value} className="choice flex-col gap-0.5 px-1 py-1.5 text-center text-sm leading-tight">
                <input type="radio" name={`${group}-${part}`} className="sr-only" checked={look[part] === value} onChange={() => onChange({ ...look, ...change })} />
                {part === "theme" ? (
                  <span className="my-1 size-10 rounded-full" style={{ background: `linear-gradient(90deg, transparent 42%, ${THEMES[value as Look["theme"]].ribbon} 42% 58%, transparent 58%), linear-gradient(140deg, ${THEMES[value as Look["theme"]].box}, ${THEMES[value as Look["theme"]].dark})` }} />
                ) : (
                  <svg viewBox="0 0 400 420" className="h-12 w-13" aria-hidden="true">
                    <BoxArt look={{ ...look, ...change }} />
                  </svg>
                )}
                {label}
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
