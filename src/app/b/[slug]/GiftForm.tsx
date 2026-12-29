"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { sendGift } from "@/app/actions";
import { ErrorText, OFFLINE } from "@/components/ErrorText";
import { Gift } from "@/components/Gift";
import { GiftPicker } from "@/components/GiftPicker";
import { CardCover, FONT_CLASS, StickerArt, WishCard } from "@/components/WishCard";
import { CARD_KEYS, CARDS, DEFAULT_TITLE, FONT_KEYS, FONTS, LIMITS, STICKER_KEYS, STICKERS, type Card, type GiftType } from "@/lib/options";

const IDEAS = {
  Warm: "May the new year bring you good health, calm days and plenty of reasons to smile.",
  Funny: "May your phone battery, your patience and your snacks all last longer this year. Happy New Year!",
  Grateful: "Thank you for being there for me this year. I'm so glad we get to start another one together.",
  हिंदी: "नया साल आपके जीवन में खुशियाँ, सेहत और सफलता लाए। नववर्ष की हार्दिक शुभकामनाएँ!",
};

export function GiftForm({ slug, owner }: { slug: string; owner: string }) {
  const router = useRouter();
  const [type, setType] = useState<GiftType>("present");
  const [card, setCard] = useState<Card>({ design: "gold", sticker: "sparkle", font: "hand", title: DEFAULT_TITLE });
  const [inside, setInside] = useState(false);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();

  const design = (change: Partial<Card>) => {
    setCard({ ...card, ...change });
    setInside(false);
  };
  const shown = { ...card, title: card.title.trim() || DEFAULT_TITLE };

  if (sent) {
    return (
      <div className="panel text-center" role="status">
        <div className="mail mx-auto" aria-hidden="true">
          <div className="mail-back" />
          <div className="mail-card wish-card">
            <CardCover card={shown} className="h-full" />
          </div>
          <div className="mail-pocket" />
          <div className="mail-flap" />
          <svg viewBox="0 0 48 48" className="mail-seal">
            <path d="M24 2q6 4 12 4 3 5 8 9-1 6 1 11-5 5-6 11-7 1-12 7-6-4-12-4-3-6-9-9 2-6-1-12 5-4 7-10 7-1 12-7Z" fill="url(#a-petal)" />
            <path d="m24 13 3.4 7.2 7.9 1-5.8 5.4 1.5 7.8-7-3.8-7 3.8 1.5-7.8-5.8-5.4 7.9-1Z" fill="#7c120f" />
          </svg>
        </div>
        <h2 className="mt-6 break-words text-3xl">Your gift is in {owner}&rsquo;s box</h2>
        <p className="mb-6 mt-2 text-mist">Now make a box of your own and see who fills it.</p>
        <div className="flex flex-col gap-3">
          <Link href="/create" className="btn">
            Make my own box
          </Link>
          <button type="button" className="btn-quiet" onClick={() => { setSent(false); setMessage(""); setInside(false); }}>
            Leave another gift
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="panel space-y-7"
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        start(async () => {
          try {
            const r = await sendGift({ slug, type, card, message, name, anonymous });
            if (!r.ok) return setError(r.error);
            setSent(true);
            router.refresh();
          } catch {
            setError(OFFLINE);
          }
        });
      }}
    >
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-3xl">Leave a gift</h2>
        <Gift key={type} type={type} className="gift-drop w-16" />
      </div>
      <GiftPicker value={type} onChange={setType} />

      <div>
        <WishCard card={shown} open={inside} message={message || "Your wish appears here."} from={anonymous ? "Anonymous" : name.trim() || "Your name"} className="mx-auto w-64" />
        <button type="button" className="btn-quiet mx-auto mt-4 flex" onClick={() => setInside(!inside)}>
          {inside ? "See the cover" : "See inside the card"}
        </button>
      </div>

      <fieldset>
        <legend className="mb-2 font-semibold">Card design</legend>
        <div className="grid grid-cols-3 gap-2">
          {CARD_KEYS.map((d) => (
            <label key={d} className="choice flex-col p-2 text-center text-sm leading-tight">
              <input type="radio" name="design" className="sr-only" checked={card.design === d} onChange={() => design({ design: d })} />
              <span className="h-10 w-full rounded-lg border border-cream/25" style={{ background: CARDS[d].bg }} />
              {CARDS[d].label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="mb-2 block font-semibold">Words on the cover</span>
        <input className="field" value={card.title} onChange={(e) => design({ title: e.target.value })} onFocus={() => setInside(false)} maxLength={LIMITS.title} placeholder={DEFAULT_TITLE} />
      </label>
      <fieldset>
        <legend className="mb-2 font-semibold">Sticker</legend>
        <div className="grid grid-cols-6 gap-1">
          {STICKER_KEYS.map((s) => (
            <label key={s} className="choice justify-center p-1.5" title={STICKERS[s]}>
              <input type="radio" name="sticker" className="sr-only" aria-label={STICKERS[s]} checked={card.sticker === s} onChange={() => design({ sticker: s })} />
              <StickerArt type={s} className="w-9" />
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-semibold">Lettering</legend>
        <div className="grid grid-cols-3 gap-2">
          {FONT_KEYS.map((f) => (
            <label key={f} className={`choice min-h-12 justify-center px-1 ${FONT_CLASS[f]}`}>
              <input type="radio" name="font" className="sr-only" checked={card.font === f} onChange={() => setCard({ ...card, font: f })} />
              {FONTS[f]}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label className="block">
          <span className="mb-2 block font-semibold">Message inside</span>
          <textarea className="field" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} onFocus={() => setInside(true)} maxLength={LIMITS.message} required />
        </label>
        <p className="mt-1 text-right text-sm text-mist">
          {message.length} of {LIMITS.message}
        </p>
        {!message && (
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="text-mist">Need an idea?</span>
            {Object.entries(IDEAS).map(([label, text]) => (
              <button key={label} type="button" className="btn-quiet min-h-11 px-4 py-1" onClick={() => { setMessage(text); setInside(true); }}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="space-y-3">
        {!anonymous && (
          <label className="block">
            <span className="mb-2 block font-semibold">Your name</span>
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} onFocus={() => setInside(true)} maxLength={LIMITS.name} required autoComplete="given-name" />
          </label>
        )}
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input type="checkbox" className="size-6 shrink-0 accent-gold" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
          Send anonymously
        </label>
        <p className="text-mist">
          {anonymous
            ? "Your name will not be saved. The card is signed “Anonymous”."
            : `The box only shows how many gifts it holds. Your name stays hidden until ${owner} opens your card.`}
        </p>
      </div>
      {error && <ErrorText>{error}</ErrorText>}
      <button className="btn w-full" disabled={pending}>
        {pending ? "Sending…" : "Send gift"}
      </button>
    </form>
  );
}
