"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { sendCard } from "@/app/actions";
import { CardReveal } from "@/components/CardReveal";
import { CardStudio } from "@/components/CardStudio";
import { useOrigin } from "@/components/CopyButton";
import { DeleteCard } from "@/components/DeleteCard";
import { Envelope } from "@/components/Envelope";
import { ErrorText, OFFLINE_SAFE } from "@/components/ErrorText";
import { Icon } from "@/components/Icon";
import { SharePanel } from "@/components/ShareBox";
import { Stage } from "@/components/Stage";
import { WishWriter } from "@/components/WishWriter";
import { useDraft, type Draft } from "@/lib/draft";
import { useReady } from "@/lib/early";
import { linkPreview } from "@/lib/link-preview";
import { DEFAULT_TITLE, LIMITS } from "@/lib/options";
import { keepCard } from "@/lib/phone";
import { cardText } from "@/lib/share-text";
import { newYear } from "@/lib/unlock";
import { isReadyWish, wishOf } from "@/lib/wishes";

type Ready = { slug: string; draft: Draft; extras: boolean };

/** A card of its own: choose it, write it, send it. */
export function CardMaker() {
  const { draft, restored, change, clear } = useDraft("card");
  const loaded = useReady();
  const [ready, setReady] = useState<Ready | null>(null);
  const [showing, setShowing] = useState(false);
  const [welcomed, setWelcomed] = useState(false);
  const [error, setError] = useState("");
  const [failures, setFailures] = useState(0);
  const [pending, start] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const step = Math.min(1, draft.step);
  const to = draft.to.trim();
  const card = { ...draft.card, title: draft.card.title.trim() || DEFAULT_TITLE };

  useLayoutEffect(() => () => setShowing(false), []);
  useEffect(() => {
    const back = (e: PopStateEvent) => {
      moved.current = true;
      setShowing(false);
      change({ step: Math.min(1, Number(e.state?.wishboxStep) || 0) });
    };
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, [change]);
  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step, ready]);

  const write = () => {
    moved.current = true;
    history.pushState({ wishboxStep: 1 }, "");
    change({ step: 1, ...(!draft.message.trim() && !draft.voice && { message: wishOf(draft.card) }) });
  };
  const back = () => {
    moved.current = true;
    if (history.state?.wishboxStep) history.back();
    else change({ step: 0 });
  };
  const seal = () =>
    start(async () => {
      setError("");
      try {
        const { id, message, promise, photo, voice, name } = draft;
        // Drawn on this phone, so that every script and every drawing looks right above the link.
        const preview = await linkPreview({ kind: "card", card, to, message, from: name, year: newYear() });
        const r = await sendCard({ id, card, to, message, promise, photo, voice, name, preview });
        if (!r.ok) return setError(r.error);
        moved.current = true;
        setFailures(0);
        keepCard({ slug: r.slug, id });
        setReady({ slug: r.slug, draft: { ...draft, card, to }, extras: r.extras });
        clear();
        if (history.state?.wishboxStep) history.back();
      } catch {
        setFailures((n) => n + 1);
        setError(OFFLINE_SAFE);
      }
    });

  if (ready) return <Send {...ready} heading={heading} onAgain={() => setReady(null)} />;

  return (
    <div className="mx-auto max-w-lg">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (step === 0) write();
          else seal();
        }}
      >
        <div className="mb-4 flex items-center justify-center gap-2">
          {step > 0 && (
            <button type="button" className="icon-btn -ml-3" aria-label="Back" onClick={back}>
              <Icon name="back" />
            </button>
          )}
          <h1 ref={heading} tabIndex={-1} className={`text-4xl outline-none ${step ? "flex-1" : "text-center"}`}>
            {step ? "Write your wish" : "Make a New Year card"}
          </h1>
        </div>
        {restored && !welcomed && (
          <p className="mb-4 flex items-center justify-between gap-3 rounded-2xl bg-panel px-4 py-1.5">
            We kept your card.
            <button type="button" className="link min-h-11 px-2" onClick={() => { setWelcomed(true); clear(); }}>
              Start again
            </button>
          </p>
        )}
        <div key={step} className="step">
          {step === 0 ? (
            <CardStudio card={draft.card} onChange={(next) => change({ card: next })} onReady={(wish) => (!draft.message.trim() || isReadyWish(draft.message, to, newYear())) && change({ message: wish })} />
          ) : (
            <div className="space-y-6">
              <label className="block">
                <span className="mb-1.5 block font-semibold">Who is it for? (optional)</span>
                <input className="field" value={draft.to} onChange={(e) => change({ to: e.target.value })} maxLength={LIMITS.name} autoComplete="off" />
              </label>
              <WishWriter draft={draft} change={change} reader={to} year={newYear()} onPreview={() => setShowing(true)} />
            </div>
          )}
        </div>
        {error && (
          <div className="mt-5">
            <ErrorText>{error}</ErrorText>
          </div>
        )}
        <div className="sticky bottom-0 z-10 -mx-5 mt-4 bg-gradient-to-t from-night via-night/95 to-transparent px-5 pb-5 pt-6">
          <button className="btn w-full" disabled={pending || !loaded}>
            {pending ? "Sealing your card…" : step === 0 ? "Next: your wish" : failures ? "Try again" : "Seal my card"}
          </button>
        </div>
      </form>
      {showing && (
        <Stage label="Preview of your card" title="How it opens" onClose={() => setShowing(false)} foot={<button type="button" className="btn-quiet w-full" onClick={() => setShowing(false)}>Back to my wish</button>}>
          <CardReveal wish={{ ...draft, card, senderName: draft.name.trim() || "you", promise: draft.promise.trim() || null }} to={to} preview />
        </Stage>
      )}
    </div>
  );
}

function Send({ slug, draft, extras, heading, onAgain }: Ready & { heading: React.RefObject<HTMLHeadingElement | null>; onAgain: () => void }) {
  const url = `${useOrigin()}/c/${slug}`;
  const { card, to, message, name, promise, photo } = draft;
  return (
    <div className="mx-auto max-w-md text-center">
      <h1 ref={heading} tabIndex={-1} className="text-4xl outline-none sm:text-5xl">
        Your card is ready
      </h1>
      <Envelope card={card} to={to} state="sealing" className="mx-auto mt-5 w-64" />
      <p className="mb-5 mt-4 text-mist">{to || "They"} will tap the seal, and the card opens{card.song === "none" ? "." : " with its song."}</p>
      {!extras && <p className="mb-4 text-mist">The photo or voice did not fit any more tonight. Your words are in.</p>}
      <SharePanel
        label={to ? `Send it to ${to}` : "Send on WhatsApp"}
        text={cardText(url, to)}
        url={url}
        source={{ kind: "card", card, to, message, from: name.trim(), year: newYear(), promise: promise.trim() || null, photo }}
        extra="picture"
      />
      <div className="mt-6 flex flex-wrap justify-center gap-x-3">
        <Link href={`/c/${slug}`} className="link flex min-h-11 items-center px-2">
          Open it myself
        </Link>
        <button type="button" className="link min-h-11 px-2" onClick={onAgain}>
          Make another card
        </button>
        <DeleteCard slug={slug} id={draft.id} onDeleted={onAgain} />
      </div>
    </div>
  );
}
