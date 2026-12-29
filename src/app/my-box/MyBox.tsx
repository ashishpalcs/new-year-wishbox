"use client";

import { motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { deleteBox, deleteGift, leaveBox, openGift } from "@/app/actions";
import { Countdown } from "@/components/Countdown";
import { ErrorText, OFFLINE } from "@/components/ErrorText";
import { Fireworks } from "@/components/Fireworks";
import { Gift } from "@/components/Gift";
import { Scene } from "@/components/Scene";
import { ShareButtons } from "@/components/ShareButtons";
import { GIFTS, type Theme } from "@/lib/options";
import type { OwnerGift } from "@/lib/store";

const PAGE = 12;

export function MyBox(p: {
  slug: string;
  name: string;
  theme: Theme;
  unlockAt: number;
  year: number;
  unlocked: boolean;
  gifts: OwnerGift[];
}) {
  const router = useRouter();
  const refresh = useCallback(() => router.refresh(), [router]);
  const [selected, setSelected] = useState<OwnerGift | null>(null);
  const [wanted, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(p.gifts.length / PAGE));
  const page = Math.min(wanted, pages - 1);
  const shown = p.gifts.slice(page * PAGE, (page + 1) * PAGE);

  // Pick up new gifts while the page is being looked at.
  useEffect(() => {
    const check = () => document.visibilityState === "visible" && refresh();
    const t = setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", check);
    };
  }, [refresh]);

  return (
    <>
      {p.unlocked && <Fireworks />}
      <div className="mb-5 text-center">
        <h1 className="break-words text-4xl font-bold">{p.unlocked ? `Happy New Year, ${p.name}!` : `${p.name}’s wish box`}</h1>
        <p className="mt-3 text-lg text-mist">
          {p.unlocked ? "Tap a gift to read the message inside." : `Messages stay sealed until midnight on 1\u00a0January\u00a0${p.year}.`}
        </p>
      </div>
      {!p.unlocked && (
        <div className="mb-6">
          <Countdown to={p.unlockAt} onDone={refresh} />
        </div>
      )}
      <Scene theme={p.theme} open={p.unlocked}>
        {p.gifts.length === 0 && <p className="text-center">No gifts yet. Share your link to get the first one.</p>}
        <ul className="mx-auto flex max-w-md flex-wrap justify-center gap-x-2 gap-y-3">
          {shown.map((g) => (
            <li key={g.id} className="w-24">
              <button
                type="button"
                className="flex w-full cursor-pointer flex-col items-center rounded-xl px-1 py-2 hover:bg-dusk"
                aria-label={`${GIFTS[g.type]} from ${g.senderName ?? "Anonymous"}${g.opened ? ", opened" : ""}`}
                onClick={() => setSelected(g)}
              >
                <Gift type={g.type} className={`w-16 ${g.opened ? "opacity-60" : ""}`} />
                <span className="mt-1 w-full truncate text-center">{g.senderName ?? "Anonymous"}</span>
                {g.opened && <span className="text-sm text-mist">Opened</span>}
              </button>
            </li>
          ))}
        </ul>
        {pages > 1 && (
          <div className="mt-4 flex items-center justify-center gap-4">
            <button type="button" className="btn-quiet" disabled={page === 0} onClick={() => setPage(page - 1)}>Earlier</button>
            <span>{page + 1} of {pages}</span>
            <button type="button" className="btn-quiet" disabled={page === pages - 1} onClick={() => setPage(page + 1)}>Later</button>
          </div>
        )}
      </Scene>
      <section className="mx-auto mt-10 max-w-lg">
        <h2 className="mb-3 text-2xl font-bold">Share your box</h2>
        <ShareButtons slug={p.slug} />
      </section>
      <Settings />
      {selected && <GiftDialog key={selected.id} gift={selected} unlocked={p.unlocked} onClose={() => { setSelected(null); refresh(); }} />}
    </>
  );
}

function GiftDialog({ gift, unlocked, onClose }: { gift: OwnerGift; unlocked: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const still = useReducedMotion();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => {
    ref.current?.showModal();
    if (!unlocked) return;
    let live = true;
    openGift(gift.id)
      .then((r) => live && (r.ok ? setMessage(r.message) : setError(r.error)))
      .catch(() => live && setError(OFFLINE));
    return () => {
      live = false;
    };
  }, [gift.id, unlocked]);

  const remove = () =>
    start(async () => {
      try {
        const r = await deleteGift(gift.id);
        if (r.ok) onClose();
        else setError(r.error);
      } catch {
        setError(OFFLINE);
      }
    });

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      aria-labelledby="gift-title"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-panel p-0 text-cream backdrop:bg-night/80"
    >
      <div className="p-6 text-center">
        <motion.div initial={still ? false : { scale: 0.6, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 10 }}>
          <Gift type={gift.type} className="mx-auto w-28" />
        </motion.div>
        <h2 id="gift-title" className="mt-3 break-words text-2xl font-bold">
          From {gift.senderName ?? "someone anonymous"}
        </h2>
        <div className="my-5" aria-live="polite">
          {error ? (
            <ErrorText>{error}</ErrorText>
          ) : !unlocked ? (
            <p className="text-mist">The message is sealed until midnight on New Year.</p>
          ) : message === null ? (
            <p className="text-mist">Opening…</p>
          ) : (
            <motion.p
              data-testid="message"
              initial={still ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-h-[45vh] overflow-y-auto whitespace-pre-wrap break-words rounded-xl bg-cream p-5 text-left text-lg text-night"
            >
              {message}
            </motion.p>
          )}
        </div>
        <button type="button" className="btn w-full" onClick={() => ref.current?.close()}>
          Close
        </button>
        <button type="button" className="link mt-4 min-h-11 px-3" disabled={pending} onClick={() => (confirming ? remove() : setConfirming(true))}>
          {pending ? "Deleting…" : confirming ? "Delete for good?" : "Delete this gift"}
        </button>
      </div>
    </dialog>
  );
}

function Settings() {
  const [confirming, setConfirming] = useState(false);
  return (
    <section className="mx-auto mt-10 max-w-lg">
      <div className="flex flex-wrap gap-x-6">
        <form action={leaveBox}>
          <button className="link min-h-11">Sign out on this device</button>
        </form>
        <button type="button" className="link min-h-11" onClick={() => setConfirming(true)}>
          Delete my box
        </button>
      </div>
      {confirming && (
        <form action={deleteBox} className="panel mt-3">
          <p>This deletes your box and every message in it. It cannot be undone.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button className="btn">Delete my box</button>
            <button type="button" className="btn-quiet" onClick={() => setConfirming(false)}>
              Keep it
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
