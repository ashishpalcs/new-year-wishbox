"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { sendGift } from "@/app/actions";
import { Chips } from "@/components/Chips";
import { ErrorText, OFFLINE } from "@/components/ErrorText";
import { GiftPicker } from "@/components/GiftPicker";
import { CardEditor } from "@/components/CardEditor";
import { CardCover, WishCard } from "@/components/WishCard";
import { music } from "@/lib/music";
import { BLANK, DEFAULT_TITLE, LIMITS, type Card, type Custom, type GiftType } from "@/lib/options";
import { READY } from "@/lib/ready-cards";
import { SONGS } from "@/lib/songs";

const STEPS = ["Pick a gift", "Choose a card", "Write your wish"];

export function GiftForm({ slug, owner }: { slug: string; owner: string }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const [type, setType] = useState<GiftType>("present");
  const [card, setCard] = useState<Card>({ design: READY[0].design, sticker: READY[0].sticker, font: READY[0].font, title: READY[0].title, song: READY[0].song, custom: null });
  const [mine, setMine] = useState<Custom>(BLANK); // kept while looking at ready-made cards
  const [inside, setInside] = useState(false);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [step]);
  const go = (to: number) => {
    moved.current = true;
    setError("");
    setInside(to === 2);
    setStep(to);
  };

  const design = (change: Partial<Card>) => {
    setCard({ ...card, ...change });
    if (change.custom) setMine(change.custom);
    setInside(false);
  };
  // A ready-made card brings its own wish, but never replaces one the friend wrote.
  const applyReady = ({ message: wish, design: d, sticker, font, title, song }: (typeof READY)[number]) => {
    design({ design: d, sticker, font, title, song, custom: null });
    if (!message.trim() || READY.some((r) => r.message === message)) setMessage(wish);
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
          <button type="button" className="btn-quiet" onClick={() => { setSent(false); setMessage(""); go(0); }}>
            Leave another gift
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        if (step < 2) return go(step + 1);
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
      <div className="mb-5 flex gap-2" aria-hidden="true">
        {STEPS.map((_, i) => (
          <span key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= step ? "bg-gold" : "bg-line/50"}`} />
        ))}
      </div>
      <h2 ref={heading} tabIndex={-1} className="mb-6 scroll-mt-6 text-3xl outline-none">
        <span className="sr-only">Step {step + 1} of 3: </span>
        {STEPS[step]}
      </h2>

      {(step === 2 || (step === 1 && !card.custom)) && (
        <button type="button" className="mx-auto mb-7 block w-52 cursor-pointer rounded-xl" onClick={() => setInside(!inside)} aria-label={inside ? "Show the cover" : "Look inside the card"}>
          <WishCard card={shown} open={inside} message={message || "Your wish appears here."} from={anonymous ? "Anonymous" : name.trim() || "Your name"} preview />
        </button>
      )}

      <div key={step} className="step space-y-6">
        {step === 0 && <GiftPicker value={type} onChange={setType} />}

        {step === 1 && (
          <>
            <div className="grid grid-cols-2 gap-1 rounded-full bg-night p-1">
              {[false, true].map((own) => (
                <button key={String(own)} type="button" aria-pressed={!!card.custom === own} className={`min-h-11 cursor-pointer rounded-full font-semibold ${!!card.custom === own ? "bg-gold text-night" : "text-cream"}`} onClick={() => design({ custom: own ? mine : null })}>
                  {own ? "Make my own" : "Ready-made"}
                </button>
              ))}
            </div>
            {card.custom ? (
              <CardEditor card={card} custom={card.custom} onChange={design} />
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2.5">
                  {READY.map((r) => (
                    <label key={r.name} className="choice block p-1" title={r.name}>
                      <input type="radio" name="ready" className="sr-only" aria-label={r.name} checked={card.design === r.design && card.sticker === r.sticker} onChange={() => applyReady(r)} />
                      <span className="wish-card pointer-events-none block">
                        <CardCover card={r} className="h-full" />
                      </span>
                    </label>
                  ))}
                </div>
                <label className="block">
                  <span className="mb-2 block font-semibold">Words on the cover</span>
                  <input className="field" value={card.title} onChange={(e) => design({ title: e.target.value })} maxLength={LIMITS.title} placeholder={DEFAULT_TITLE} />
                </label>
              </>
            )}
            <Chips label="Song when the card opens" value={card.song} options={[["none", "No song"], ...SONGS.map((s): [string, string] => [s.key, s.title])]} onPick={(song) => { design({ song }); music.play(song); }} />
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <label className="block">
                <span className="mb-2 block font-semibold">Message inside</span>
                <textarea className="field" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={LIMITS.message} required />
              </label>
              <p className="mt-1 text-right text-sm text-mist">
                {message.length} of {LIMITS.message}
              </p>
              {!message && (
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="text-mist">Need an idea?</span>
                  {READY.filter((r) => ["Sparkle", "Just for laughs", "Thank you", "Diya light"].includes(r.name)).map(({ name: label, message: text }) => (
                    <button key={label} type="button" className="btn-quiet min-h-11 px-4 py-1" onClick={() => { setMessage(text); setInside(true); }}>
                      {label === "Diya light" ? "हिंदी" : label === "Sparkle" ? "Warm" : label === "Just for laughs" ? "Funny" : label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-3">
              {!anonymous && (
                <label className="block">
                  <span className="mb-2 block font-semibold">Your name</span>
                  <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={LIMITS.name} required autoComplete="given-name" />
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
          </>
        )}
      </div>

      {error && (
        <div className="mt-5">
          <ErrorText>{error}</ErrorText>
        </div>
      )}
      <button className="btn mt-7 w-full" disabled={pending}>
        {pending ? "Sending…" : step < 2 ? "Next" : "Send gift"}
      </button>
      {step > 0 && (
        <button type="button" className="link mx-auto mt-3 block min-h-11 px-4" onClick={() => go(step - 1)}>
          Back
        </button>
      )}
    </form>
  );
}
