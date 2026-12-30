"use client";

import { useCallback, useEffect, useEffectEvent, useState, useTransition } from "react";
import { deleteGift, openGift, reactTo } from "@/app/actions";
import { CardReveal, isStill } from "@/components/CardReveal";
import { ErrorText } from "@/components/ErrorText";
import { Gift } from "@/components/Gift";
import { Icon } from "@/components/Icon";
import type { ShareTarget } from "@/components/ShareStudio";
import { Stage } from "@/components/Stage";
import { REACTION_ART } from "@/components/art/reactions";
import { LoadNote, useLoaded } from "@/lib/load";
import { music } from "@/lib/music";
import { REACTION_KEYS, REACTIONS, type Reaction } from "@/lib/options";
import type { OpenedGift, OwnerGift } from "@/lib/store";

const loadStudio = () => import("@/components/ShareStudio").then((m) => m.ShareStudio);

/** One gift after another, without going back to the box in between. */
export function Story({ gifts, first, owner, year, onOpened, onDeleted, onClose }: {
  gifts: OwnerGift[];
  first: string;
  owner: string;
  year: number;
  onOpened: (id: string) => void;
  onDeleted: (id: string) => void;
  onClose: () => void;
}) {
  const [id, setId] = useState(first);
  const at = gifts.findIndex((g) => g.id === id);
  const gift = gifts[at];
  const next = gifts.find((g) => !g.opened && g.id !== id);
  if (!gift) return null;
  return (
    <OpenedCard
      key={id}
      gift={gift}
      title={`${at + 1} of ${gifts.length}`}
      quick={id !== first}
      owner={owner}
      year={year}
      onOpened={onOpened}
      onDeleted={() => {
        if (next) setId(next.id);
        else onClose();
        onDeleted(id);
      }}
      onNext={next && (() => setId(next.id))}
      onClose={onClose}
    />
  );
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

function OpenedCard({ gift, title, quick, owner, year, onOpened, onDeleted, onNext, onClose }: {
  gift: OwnerGift;
  title: string;
  /** From the second gift on, the cover does not wait as long. */
  quick: boolean;
  owner: string;
  year: number;
  onOpened: (id: string) => void;
  onDeleted: () => void;
  onNext?: () => void;
  onClose: () => void;
}) {
  const { id } = gift;
  const [again] = useState(gift.opened);
  const [inside, setInside] = useState<OpenedGift | null>(null);
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);
  const [sharing, setSharing] = useState<ShareTarget | null>(null);
  const studio = useLoaded(loadStudio);
  const ShareStudio = studio.value;
  const [more, setMore] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pending, start] = useTransition();

  const opened = useEffectEvent(onOpened);
  // The gift shakes for at least a moment, then its card appears.
  useEffect(() => {
    let live = true;
    const shake = again || isStill() ? 0 : quick ? 900 : 1500;
    if (shake) music.thump();
    const bumps = shake ? setInterval(() => music.thump(), 500) : undefined;
    Promise.all([openGift(id), wait(shake)])
      .then(([r]) => {
        if (!live) return;
        if (!r.ok) return setError(r.error);
        setInside(r.gift);
        music.chime();
        opened(id);
      })
      .catch(() => live && setError("No signal. This gift is still safe."))
      .finally(() => clearInterval(bumps));
    return () => {
      live = false;
      clearInterval(bumps);
    };
  }, [id, again, quick, tries]);

  const remove = () =>
    start(async () => {
      try {
        const r = await deleteGift(id);
        if (r.ok) onDeleted();
        else setError(r.error);
      } catch {
        setError("Not deleted. Try again in a moment.");
      }
    });

  const sender = inside?.senderName;
  return (
    <Stage
      label="A gift from your wish box"
      title={title}
      onClose={onClose}
      foot={
        inside && (
          <div className="step space-y-1 [@media(min-height:44rem)]:space-y-3">
            <Answer id={id} given={inside.reply} />
            <button type="button" className="btn w-full" onClick={onNext ?? onClose}>
              {onNext ? "Open the next gift" : again ? "Back to my box" : "That was the last one"}
            </button>
            <div className="flex flex-wrap justify-center gap-x-2">
              <button type="button" className="link flex min-h-11 items-center gap-1.5 px-2 text-sm sm:text-base" onClick={() => { setSharing("status"); void studio.open(); }}>
                <Icon name="status" className="text-gold" /> WA Status
              </button>
              <button type="button" className="link flex min-h-11 items-center gap-1.5 px-2 text-sm sm:text-base" onClick={() => { setSharing("story"); void studio.open(); }}>
                <Icon name="instagram" className="text-gold" /> Insta Story
              </button>
              <button type="button" className="link flex min-h-11 items-center gap-1.5 px-2 text-sm sm:text-base" aria-expanded={more} onClick={() => setMore(!more)}>
                <Icon name="more" className="text-gold" /> More
              </button>
            </div>
            {sharing && !ShareStudio && <LoadNote state={studio.state} />}
            {more && !deleting && (
              <button type="button" className="link mx-auto flex min-h-11 items-center gap-2 px-2" onClick={() => setDeleting(true)}>
                <Icon name="trash" /> Delete this card
              </button>
            )}
            {deleting && (
              <div className="rounded-2xl bg-night p-4 text-center">
                <p className="font-semibold">Delete this card for ever?</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" className="btn-quiet" disabled={pending} onClick={remove}>
                    {pending ? "Deleting…" : "Delete"}
                  </button>
                  <button type="button" className="btn min-h-12 px-3 py-1" onClick={() => { setDeleting(false); setMore(false); }}>
                    Keep it
                  </button>
                </div>
              </div>
            )}
          </div>
        )
      }
    >
      {inside ? (
        <>
          <CardReveal
            wish={{ ...inside, photo: inside.photo ? `/api/gift/${id}/photo` : null, voice: inside.voice ? `/api/gift/${id}/voice` : null }}
            to={owner}
            hold={again ? 400 : quick ? 1000 : 2000}
          />
          {error && <ErrorText>{error}</ErrorText>}
        </>
      ) : (
        <div className="text-center" aria-live="polite">
          <Gift type={gift.type} className={`mx-auto w-40 ${error ? "" : "gift-shake"}`} />
          {error ? (
            <div className="mt-6 space-y-4">
              <ErrorText>{error}</ErrorText>
              <button type="button" className="btn" onClick={() => { setError(""); setTries(tries + 1); }}>
                Try again
              </button>
            </div>
          ) : (
            <p className="mt-6 text-mist">Opening…</p>
          )}
        </div>
      )}
      {sharing && ShareStudio && inside && (
        <ShareStudio
          source={{ kind: "card", card: inside.card, to: owner, message: inside.message, from: sender ?? "Anonymous", promise: inside.promise, photo: inside.photo ? `/api/gift/${id}/photo` : null, year }}
          caption={sender ? `A New Year wish from ${sender}. Thank you! ${location.origin}` : `A New Year wish from my box. ${location.origin}`}
          url={location.origin}
          start={sharing}
          defaultWish
          onClose={() => setSharing(null)}
        />
      )}
    </Stage>
  );
}

/** Six ways to answer. The friend sees it on the phone the gift was sent from. */
function Answer({ id, given }: { id: string; given: Reaction | null }) {
  const [reply, setReply] = useState(given);
  const [note, setNote] = useState("");
  const send = useCallback(
    async (next: Reaction) => {
      const old = reply;
      setReply(next);
      setNote("");
      try {
        const r = await reactTo(id, next);
        if (!r.ok) throw new Error();
        setNote(`Sent: ${REACTIONS[next]}. They will see it when they open your link again.`);
      } catch {
        setReply(old);
        setNote("Not sent. Tap again.");
      }
    },
    [id, reply],
  );
  return (
    <div>
      <div className="flex justify-center gap-1" role="group" aria-label="Answer this wish">
        {REACTION_KEYS.map((r) => (
          <button key={r} type="button" aria-pressed={reply === r} aria-label={REACTIONS[r]} title={REACTIONS[r]} className={`flex size-12 cursor-pointer items-center justify-center rounded-full transition-transform ${reply === r ? "scale-110 bg-gold/30" : "hover:bg-dusk"}`} onClick={() => send(r)}>
            <svg viewBox="0 0 48 48" className="w-9" aria-hidden="true">
              {REACTION_ART[r]}
            </svg>
          </button>
        ))}
      </div>
      <p className="text-center text-sm text-mist" aria-live="polite">
        {note}
      </p>
    </div>
  );
}
