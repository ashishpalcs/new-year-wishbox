"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { sendGift, takeBack } from "@/app/actions";
import { CardReveal } from "@/components/CardReveal";
import { CardStudio } from "@/components/CardStudio";
import { Countdown } from "@/components/Countdown";
import { Envelope } from "@/components/Envelope";
import { ErrorText, OFFLINE_SAFE, SendNote } from "@/components/ErrorText";
import { Gift } from "@/components/Gift";
import { Icon } from "@/components/Icon";
import { Midnight } from "@/components/Midnight";
import { Scene } from "@/components/Scene";
import { Stage } from "@/components/Stage";
import { WishWriter } from "@/components/WishWriter";
import { REACTION_ART } from "@/components/art/reactions";
import { depth, enter, inPreview, useDraft } from "@/lib/draft";
import { useEarlyTap, useSettled } from "@/lib/early";
import { DEFAULT_TITLE, GIFT_KEYS, GIFTS, LIMITS, REACTIONS, type Card, type GiftType, type Look, type Reaction } from "@/lib/options";
import { keepSent, newId, sentTo, useMine, type Sent } from "@/lib/phone";
import { whatsapp } from "@/lib/share-text";
import { sky } from "@/lib/sky";
import { isReadyWish, wishOf } from "@/lib/wishes";

export type Visit = { slug: string; owner: string; greeting: string; look: Look; total: number; unlockAt: number; unlocked: boolean; year: number; owns: boolean };

const STEPS = ["Pick a gift", "Choose a card", "Write your wish"];
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export function FriendBox(box: Visit) {
  const { slug, owner, look, year } = box;
  const { draft, restored, change, clear } = useDraft(slug);
  const mine = useMine();
  const [open, setOpen] = useState(box.unlocked);
  // Gifts from this visit, until the server has counted them itself.
  const [added, setAdded] = useState({ to: box.total, n: 0 });
  const [sent, setSent] = useState<{ id: string; card: Card; extras: boolean } | null>(null);
  const [showing, setShowing] = useState(false);
  const [chosen, setChosen] = useState(false);
  const [welcomed, setWelcomed] = useState(false);
  const [error, setError] = useState("");
  const [failures, setFailures] = useState(0);
  const [pending, start] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  // From the moment of sending until the next gift, every entry in the history means the start.
  const done = useRef(false);

  const { step } = draft;
  const more = added.to === box.total ? added.n : 0;
  const count = box.total + more;
  const add = (n: number) => setAdded({ to: box.total, n: more + n });
  const full = box.total >= LIMITS.giftsPerBox;
  const card = { ...draft.card, title: draft.card.title.trim() || DEFAULT_TITLE };

  useLayoutEffect(() => () => setShowing(false), []);
  // The phone's own back button goes one step back, not off the page.
  useEffect(() => {
    const back = (e: PopStateEvent) => {
      moved.current = true;
      setShowing(false);
      change({ step: done.current ? 0 : Math.min(2, Number(e.state?.wishboxStep) || 0) });
    };
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, [change]);
  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [step, sent]);

  const go = (to: number) => {
    moved.current = true;
    setError("");
    if (to > step) enter(step, to);
    // A ready-made card is complete: it brings its own wish, for those who have no words yet.
    change({ step: to, ...(to === 2 && !draft.message.trim() && !draft.voice && { message: wishOf(draft.card) }) });
  };
  const back = () => (depth() ? history.back() : go(step - 1));
  const again = () => {
    done.current = false;
    setSent(null);
    go(0);
  };
  const pick = (type: GiftType) => {
    setChosen(true);
    change({ type });
    go(1);
  };
  useEarlyTap((gift) => step === 0 && !sent && Object.hasOwn(GIFTS, gift) && pick(gift as GiftType));

  const preview = () => {
    enter(step, step, true);
    setShowing(true);
  };
  const closePreview = () => {
    if (!showing) return;
    setShowing(false);
    if (inPreview()) history.back();
  };

  const settled = useSettled(`${step} ${showing}`);
  const send = () =>
    start(async () => {
      setError("");
      try {
        const { type, message, promise, photo, voice, name, anonymous } = draft;
        // Another tab with the same kept card may have sent it already. This one is then a gift of its own.
        const id = sentTo(slug).some((g) => g.id === draft.id) ? newId() : draft.id;
        if (id !== draft.id) change({ id });
        const r = await sendGift({ id, slug, type, card, message, promise, photo, voice, name, anonymous });
        if (!r.ok) {
          if ("opened" in r) {
            keepSent(slug, [...sentTo(slug), { id }]); // the first version did arrive
            change({ id: newId() });
          }
          return setError(r.error);
        }
        keepSent(slug, [...sentTo(slug), { id }]);
        moved.current = done.current = true;
        setFailures(0);
        setSent({ id, card, extras: r.extras });
        clear();
        // The steps are done, so the back button should leave the page again.
        if (depth()) history.go(-depth());
      } catch {
        setFailures((n) => n + 1);
        setError(OFFLINE_SAFE);
      }
    });

  return (
    <>
      <div className="text-center">
        {box.owns && (
          <p className="mx-auto mb-3 flex w-fit flex-wrap items-center justify-center gap-x-3 rounded-2xl bg-panel px-4 py-1 text-mist">
            This is your box, as friends see it.
            <Link href="/my-box" className="link flex min-h-11 items-center font-semibold text-gold">
              Go to my box
            </Link>
          </p>
        )}
        <h1 className="break-words text-4xl sm:text-5xl">{owner}&rsquo;s wish box</h1>
        {step === 0 && !sent && (
          <>
            <p className="mx-auto mt-2 max-w-md text-mist">
              {open ? <>Leave {owner} a card with a wish. They can open it straight away.</> : <>Leave {owner} a card with a secret wish. It stays sealed until {year} begins.</>}
            </p>
            {box.greeting && <p className="mx-auto mt-2 max-w-md break-words font-hand text-xl text-gold">“{box.greeting}”</p>}
          </>
        )}
      </div>

      {(step === 0 || sent) && (
        <Scene look={look} name={owner} open={open} lights={count} size="small">
          <p className="text-center font-semibold">
            <span aria-live="polite">{count ? `${plural(count, "gift")} inside. ` : open ? "No gifts yet. " : "No gifts yet. Light the first lantern. "}</span>
            {!open && (
              <span className="text-mist">
                Opens in <Countdown to={box.unlockAt} variant="line" onDone={() => setOpen(true)} />
              </span>
            )}
          </p>
        </Scene>
      )}
      <Answers slug={slug} owner={owner} open={open} onTaken={() => add(-1)} hidden={!!sent || step > 0} />

      <div className="mx-auto max-w-lg">
        {sent ? (
          <SentScreen
            {...sent}
            slug={slug}
            owner={owner}
            open={open}
            hasBox={mine.length > 0}
            heading={heading}
            onLanded={() => {
              add(1);
              sky.lantern();
            }}
            onAgain={again}
            onTaken={() => {
              add(-1);
              again();
            }}
          />
        ) : full ? (
          <div className="panel text-center">
            <h2 className="text-3xl">This box is full</h2>
            <p className="mt-2 text-mist">It holds {LIMITS.giftsPerBox} gifts and cannot take more. You can still send {owner} a card of its own.</p>
            <Link href="/card" className="btn mt-5 w-full">
              Make a New Year card
            </Link>
          </div>
        ) : (
          <form
            className="panel"
            onSubmit={(e) => {
              e.preventDefault();
              if (step === 1) go(2);
              else if (step === 2 && settled()) send();
            }}
          >
            {restored && !welcomed && (
              <p className="mb-4 flex items-center justify-between gap-3 rounded-2xl bg-night px-4 py-1.5">
                We kept your card.
                <button type="button" className="link min-h-11 px-2" onClick={() => { setWelcomed(true); clear(); }}>
                  Start again
                </button>
              </p>
            )}
            <div className="mb-4 flex items-center gap-2">
              {step > 0 && (
                <button type="button" className="icon-btn -ml-3" aria-label="Back" onClick={back}>
                  <Icon name="back" />
                </button>
              )}
              <h2 ref={heading} tabIndex={-1} className="flex-1 scroll-mt-20 text-3xl outline-none">
                <span className="sr-only">Step {step + 1} of 3: </span>
                {STEPS[step]}
              </h2>
              <span className="flex gap-1.5" aria-hidden="true">
                {STEPS.map((_, i) => (
                  <span key={i} className={`size-2 rounded-full ${i <= step ? "bg-gold" : "bg-line/60"}`} />
                ))}
              </span>
            </div>

            <div key={step} className="step">
              {step === 0 && (
                <div className="grid grid-cols-4 gap-1.5">
                  {GIFT_KEYS.map((g) => (
                    <button key={g} type="button" data-gift={g} suppressHydrationWarning className={`gift-hover flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 px-0.5 py-2 text-sm leading-tight transition-colors hover:bg-dusk data-tapped:border-gold data-tapped:bg-dusk ${(restored || chosen) && draft.type === g ? "border-gold bg-dusk" : "border-transparent"}`} onClick={() => pick(g)}>
                      <Gift type={g} className="w-13" />
                      {GIFTS[g]}
                    </button>
                  ))}
                </div>
              )}
              {step === 1 && (
                <CardStudio
                  card={draft.card}
                  onChange={(next) => change({ card: next })}
                  // A ready-made card brings its own wish, but never replaces one the friend wrote.
                  onReady={(wish) => (!draft.message.trim() || isReadyWish(draft.message, owner, year)) && change({ message: wish })}
                />
              )}
              {step === 2 && <WishWriter draft={draft} change={change} reader={owner} asks={box.greeting} year={year} canHide onPreview={preview} />}
            </div>

            {step > 0 && (
              <div className="sticky bottom-0 z-10 -mx-6 -mb-6 rounded-b-3xl bg-panel px-6 pb-5 pt-3 sm:-mx-8 sm:-mb-8 sm:px-8">
                <SendNote error={error} failures={failures} pending={pending} />
                {step === 2 && !draft.anonymous && <p className="mb-2 text-center text-sm text-mist">{open ? `${owner} can open it straight away.` : `${owner} sees only a gift until your card is opened.`}</p>}
                <button className="btn w-full" disabled={pending}>
                  {pending ? "Sealing…" : step === 1 ? "Next: your wish" : failures ? "Try again" : "Seal and send"}
                </button>
              </div>
            )}
          </form>
        )}

        {step === 0 && !sent && !full && !box.owns && (
          <div className="mt-5 text-center">
            <p className="mb-3 text-sm text-mist">Want one for yourself, or just want to send a card?</p>
            <div className="flex flex-wrap justify-center gap-2.5">
              <Link href={mine.length > 0 ? "/my-box" : "/create"} className="btn-quiet min-h-11 px-5 py-2 text-base">
                {mine.length > 0 ? "Go to my box" : "Create your own wish box"}
              </Link>
              <Link href="/card" className="btn-quiet min-h-11 px-5 py-2 text-base">
                Make a New Year card
              </Link>
            </div>
          </div>
        )}
      </div>

      {showing && (
        <Stage label="Preview of your card" title={`As ${owner} will see it`} onClose={closePreview} foot={<button type="button" className="btn-quiet w-full" onClick={closePreview}>Back to my wish</button>}>
          <CardReveal wish={{ ...draft, card, senderName: draft.anonymous ? null : draft.name.trim() || "you", promise: draft.promise.trim() || null }} to={owner} preview />
        </Stage>
      )}
      {!box.unlocked && (
        <Midnight to={box.unlockAt} year={year} look={look} name={owner} lights={count} quiet={(step > 0 && !sent) || showing} onZero={() => setOpen(true)}>
          <p className="text-2xl">Happy New Year! {owner} can open the gifts now.</p>
          <a className="btn mt-5" href={whatsapp(`Happy New Year, ${owner}! Your wish box is open now.`)} target="_blank" rel="noreferrer">
            <Icon name="whatsapp" className="mr-2 size-6" />
            Wish {owner} on WhatsApp
          </a>
        </Midnight>
      )}
    </>
  );
}

function SentScreen({ id, card, extras, slug, owner, open, hasBox, heading, onLanded, onAgain, onTaken }: {
  id: string;
  card: Card;
  extras: boolean;
  slug: string;
  owner: string;
  open: boolean;
  hasBox: boolean;
  heading: React.RefObject<HTMLHeadingElement | null>;
  onLanded: () => void;
  onAgain: () => void;
  onTaken: () => void;
}) {
  const landed = useRef(false);
  const land = useCallback(() => {
    if (landed.current) return;
    landed.current = true;
    onLanded();
  }, [onLanded]);
  return (
    <div className="panel text-center">
      <Envelope card={card} to={owner} state="sealing" onDone={land} className="mx-auto w-56" />
      <h2 ref={heading} tabIndex={-1} className="mt-5 scroll-mt-20 break-words text-3xl outline-none">
        Your gift is in {owner}&rsquo;s box
      </h2>
      <p className="mt-2 text-mist">
        {open ? <>{owner} can open it now.</> : <>That new lantern is yours.</>} If {owner} answers, you will see it here on this phone.
      </p>
      {!extras && <p className="mt-2 text-mist">The photo or voice did not fit any more tonight. Your words are in.</p>}
      <div className="mt-6 flex flex-col gap-3">
        <Link href={hasBox ? "/my-box" : "/create"} className="btn">
          {hasBox ? "Go to my box" : "Make my own box"}
        </Link>
        <a className="btn-quiet gap-2" href={whatsapp(open ? "Happy New Year! I left something for you in your wish box." : "I left something in your New Year wish box. No peeking till midnight.")} target="_blank" rel="noreferrer">
          <Icon name="whatsapp" />
          Tell {owner} on WhatsApp
        </a>
        <div className="flex flex-wrap justify-center gap-x-4">
          <button type="button" className="link min-h-11 px-2" onClick={onAgain}>
            Leave another gift
          </button>
          {!open && <TakeBack slug={slug} id={id} onTaken={onTaken} />}
        </div>
      </div>
    </div>
  );
}

function TakeBack({ slug, id, label = "Take it back", onTaken }: { slug: string; id: string; label?: string; onTaken: () => void }) {
  const [asking, setAsking] = useState(false);
  const [refused, setRefused] = useState("");
  const [offline, setOffline] = useState(false);
  const [pending, start] = useTransition();
  // The box is open now, so another try cannot work.
  if (refused) return <ErrorText>{refused}</ErrorText>;
  return (
    <>
      <button
        type="button"
        className="link min-h-11 px-2"
        disabled={pending}
        onClick={() => {
          if (!asking) return setAsking(true);
          setOffline(false);
          start(async () => {
            try {
              const r = await takeBack(slug, id);
              if (!r.ok) return setRefused(r.error);
              keepSent(slug, sentTo(slug).filter((g) => g.id !== id));
              onTaken();
            } catch {
              setOffline(true);
            }
          });
        }}
      >
        {pending ? "Taking it back…" : asking ? "Yes, take it out of the box" : label}
      </button>
      {offline && <ErrorText>No signal. Try again in a moment.</ErrorText>}
    </>
  );
}

/** What became of the gifts this phone has sent: an answer from the owner, or a way to take one back. */
function Answers({ slug, owner, open, hidden, onTaken }: { slug: string; owner: string; open: boolean; hidden: boolean; onTaken: () => void }) {
  const [gifts, setGifts] = useState<Sent[]>([]);
  useEffect(() => {
    const asked = sentTo(slug);
    if (!asked.length) return;
    const stop = new AbortController();
    fetch("/api/receipts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, ids: asked.map((g) => g.id) }), signal: stop.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((found: { id: string; reply: Reaction | null }[]) => {
        // In the order of sending, whatever the order of the answer.
        const now = asked.flatMap(({ id }) => found.filter((g) => g.id === id).map((g) => ({ id, ...(g.reply && { reply: g.reply }) })));
        // One rocket for an answer that was not there last time.
        if (now.some((g) => g.reply && g.reply !== asked.find((s) => s.id === g.id)?.reply)) sky.rocket();
        // On a slow connection another gift may have been sent since the question.
        keepSent(slug, [...now, ...sentTo(slug).filter((g) => !asked.some((a) => a.id === g.id))]);
        setGifts(now);
      })
      .catch(() => {});
    return () => stop.abort();
  }, [slug]);

  const last = gifts.at(-1);
  const answers = gifts.flatMap((g) => (g.reply && Object.hasOwn(REACTIONS, g.reply) ? [g.reply] : []));
  if (hidden || !last) return null;
  return (
    <div className="mx-auto mb-4 max-w-lg rounded-2xl bg-dusk px-4 py-2 text-center">
      {answers.length ? (
        [...new Set(answers)].map((a) => (
          <p key={a} className="flex items-center justify-center gap-3 py-1 text-lg">
            <svg viewBox="0 0 48 48" className="w-10 shrink-0" aria-hidden="true">
              {REACTION_ART[a]}
            </svg>
            <span className="break-words">
              {owner} opened your card: <strong>{REACTIONS[a]}</strong>
            </span>
          </p>
        ))
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-x-2">
          {gifts.length === 1 ? "Your gift is in this box." : `${gifts.length} of these gifts are yours.`}
          {!open && (
            <TakeBack key={last.id} slug={slug} id={last.id} label={gifts.length > 1 ? "Take back the last one" : undefined} onTaken={() => { setGifts((all) => all.filter((g) => g.id !== last.id)); onTaken(); }} />
          )}
        </div>
      )}
    </div>
  );
}
