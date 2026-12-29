"use client";

import { useRef, useState } from "react";
import type { Draft } from "@/lib/draft";
import { DEFAULT_TITLE, LIMITS } from "@/lib/options";
import { fill, isReadyWish, PROMISES, STARTERS, WISHES, type WishFor } from "@/lib/wishes";
import { Icon } from "./Icon";
import { PhotoPicker } from "./PhotoPicker";
import { Segments } from "./Segments";
import { Switch } from "./Switch";
import { VoiceRecorder } from "./VoiceRecorder";
import { FONT_CLASS, WishCard } from "./WishCard";

const chip = "min-h-11 cursor-pointer rounded-full border px-4 font-semibold transition-colors";
const chipOn = "border-gold bg-gold text-night";
const chipOff = "border-line hover:border-gold";

/** A ready wish for those who do not know how to say it. It never replaces words that were typed. */
function Ideas({ reader, year, message, onUse }: { reader: string; year: number; message: string; onUse: (message: string) => void }) {
  const [who, setWho] = useState<WishFor>("friend");
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [turn, setTurn] = useState(0);
  // Without a name on the card, the wishes that speak to someone by name make no sense.
  const list = WISHES[who][lang].filter((w) => reader || !w.includes("{name}"));
  const idea = fill(list[turn % list.length], reader, year);
  const joined = message.trim() ? `${message.trim()}\n\n${idea}` : idea;
  const fits = joined.length <= LIMITS.message;
  return (
    <div className="step space-y-3 rounded-2xl bg-night p-4">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Who is it for?">
        {(Object.keys(WISHES) as WishFor[]).map((w) => (
          <button key={w} type="button" aria-pressed={who === w} className={`${chip} text-sm ${who === w ? chipOn : chipOff}`} onClick={() => { setWho(w); setTurn(0); }}>
            {WISHES[w].label}
          </button>
        ))}
      </div>
      <Segments label="Language" value={lang} options={[["en", "English"], ["hi", "हिंदी"]]} onPick={(l) => { setLang(l); setTurn(0); }} />
      <p aria-live="polite" lang={lang} className="min-h-19 text-lg">{idea}</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn-quiet" onClick={() => setTurn(turn + 1)}>
          Another one
        </button>
        <button type="button" className="btn-quiet border-gold" disabled={!fits} onClick={() => onUse(joined)}>
          {!fits ? "No room for this one" : message.trim() ? "Add to my wish" : "Use this"}
        </button>
      </div>
      {!message.trim() && (
        <div>
          <p className="mb-1 text-sm text-mist">Or start with</p>
          <div className="flex flex-wrap gap-1.5">
            {STARTERS.map((s) => (
              <button key={s} type="button" className={`${chip} ${chipOff} text-sm`} onClick={() => onUse(fill(s, reader, year))}>
                {fill(s, reader, year).trim()}…
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Promise({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  if (!open && !value) {
    return (
      <button type="button" className="btn-quiet w-full gap-2" onClick={() => setOpen(true)}>
        <Icon name="ticket" /> Add a promise
      </button>
    );
  }
  return (
    <fieldset className="step space-y-3 rounded-2xl bg-night p-4">
      <legend className="sr-only">A promise</legend>
      <p className="font-semibold">A promise, as a golden ticket</p>
      <div className="flex flex-wrap gap-1.5">
        {PROMISES.map((p) => (
          <button key={p} type="button" aria-pressed={value === p} className={`${chip} text-sm ${value === p ? chipOn : chipOff}`} onClick={() => onChange(p)}>
            {p}
          </button>
        ))}
      </div>
      <input className="field" aria-label="Your own promise" placeholder="Or write your own" value={value} maxLength={LIMITS.promise} onChange={(e) => onChange(e.target.value)} />
      <button type="button" className="link min-h-11 px-1" onClick={() => { onChange(""); setOpen(false); }}>
        No promise
      </button>
    </fieldset>
  );
}

/** Safari jumps to an empty field without leaving room for the bar at the bottom. */
const showField = (e: React.InvalidEvent<HTMLElement>) => {
  const field = e.currentTarget;
  requestAnimationFrame(() => field.scrollIntoView({ block: "nearest" }));
};

/** The last step for a gift and for a card of its own: the words, and what goes with them. */
export function WishWriter({ draft, change, reader, asks, year, canHide, onPreview }: {
  draft: Draft;
  change: (change: Partial<Draft>) => void;
  /** Who will read it. Empty when a card has no name on it. */
  reader: string;
  asks?: string;
  year: number;
  /** Gifts may be sent without a name. */
  canHide?: boolean;
  onPreview: () => void;
}) {
  const [helping, setHelping] = useState(false);
  const text = useRef<HTMLTextAreaElement>(null);
  const { message, name, anonymous, card } = draft;
  const from = anonymous ? "Anonymous" : `From ${name.trim() || "you"}`;
  return (
    <div className="space-y-6">
      <div>
        {asks && <p className="mb-3 break-words text-mist">{reader} asks: “{asks}”</p>}
        <label className="block">
          <span className="mb-1.5 block font-semibold">Your wish</span>
          <textarea ref={text} onInvalid={showField} aria-label="Your wish" className={`field ${FONT_CLASS[card.font]}`} rows={4} value={message} onChange={(e) => change({ message: e.target.value })} maxLength={LIMITS.message} required={!draft.voice} />
        </label>
        <div className="flex items-center justify-between">
          <button type="button" className="link min-h-11 pr-3" aria-expanded={helping} onClick={() => setHelping(!helping)}>
            {helping ? "Close the ideas" : "Help me say it"}
          </button>
          {message.length > 400 && <span className="text-sm text-mist">{LIMITS.message - message.length} left</span>}
          {isReadyWish(message, reader, year) && (
            <button type="button" className="link min-h-11 pl-3" onClick={() => { change({ message: "" }); text.current?.focus(); }}>
              Write my own
            </button>
          )}
        </div>
        {helping && <Ideas reader={reader} year={year} message={message} onUse={(m) => { change({ message: m }); setHelping(false); }} />}
      </div>

      <div>
        <WishCard card={{ ...card, title: card.title.trim() || DEFAULT_TITLE }} open to={reader} message={message || (draft.voice ? "" : "Your wish appears here.")} from={from} preview className="mx-auto w-full max-w-64" />
        <button type="button" className="link mx-auto mt-3 flex min-h-11 items-center gap-2 px-3" onClick={onPreview}>
          <Icon name="play" className="text-gold" />
          {reader ? <>See it as {reader} will</> : "See how it opens"}
        </button>
      </div>

      <div className="space-y-3">
        <PhotoPicker value={draft.photo} onChange={(photo) => change({ photo })} />
        <VoiceRecorder value={draft.voice} onChange={(voice) => change({ voice })} />
        <Promise value={draft.promise} onChange={(promise) => change({ promise })} />
        {anonymous && (draft.photo || draft.voice) && <p className="text-mist">A photo or your voice may give you away.</p>}
      </div>

      <div className="space-y-2">
        {!anonymous && (
          <label className="block">
            <span className="mb-1.5 block font-semibold">Your name</span>
            <input className="field" onInvalid={showField} value={name} onChange={(e) => change({ name: e.target.value })} maxLength={LIMITS.name} required autoComplete="given-name" />
          </label>
        )}
        {canHide && (
          <Switch on={anonymous} onChange={(on) => change({ anonymous: on })}>
            Send without my name
          </Switch>
        )}
      </div>
    </div>
  );
}
