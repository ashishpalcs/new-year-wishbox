"use client";

import { useState } from "react";
import { useEarlyText } from "@/lib/early";
import { LIMITS, type Look } from "@/lib/options";
import { BoxDresser } from "./BoxDresser";
import { WishBox } from "./WishBox";

export type BoxDetails = { name: string; greeting: string; look: Look };

/** A live wish box with everything that can be changed about it. */
export function BoxFields({ value, onChange }: { value: BoxDetails; onChange: (value: BoxDetails) => void }) {
  const [more, setMore] = useState(!!value.greeting);
  const name = useEarlyText(value.name, (typed) => onChange({ ...value, name: typed }));
  return (
    <>
      <WishBox look={value.look} name={value.name.trim() || "Your name"} className="mx-auto w-48" />
      <label className="block">
        <span className="mb-1.5 block font-semibold">Your name</span>
        <input ref={name} className="field" value={value.name} onChange={(e) => onChange({ ...value, name: e.target.value })} maxLength={LIMITS.name} required autoComplete="given-name" enterKeyHint="done" />
      </label>
      <BoxDresser look={value.look} onChange={(look) => onChange({ ...value, look })} />
      {more ? (
        <label className="block">
          <span className="mb-1.5 block font-semibold">A line for your friends</span>
          <textarea className="field" rows={2} value={value.greeting} onChange={(e) => onChange({ ...value, greeting: e.target.value })} maxLength={LIMITS.greeting} placeholder="Tell me your best memory of us this year" />
        </label>
      ) : (
        <button type="button" className="link mx-auto block min-h-11 px-3" onClick={() => setMore(true)}>
          Add a line for your friends
        </button>
      )}
    </>
  );
}
