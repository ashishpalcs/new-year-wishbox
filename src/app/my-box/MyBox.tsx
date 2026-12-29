"use client";

import confetti from "canvas-confetti";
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
import { WishCard } from "@/components/WishCard";
import { music } from "@/lib/music";
import { GIFTS, type Theme } from "@/lib/options";
import type { OpenedGift, OwnerGift } from "@/lib/store";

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
  const [selected, setSelected] = useState<(OwnerGift & { number: number }) | null>(null);
  const [wanted, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(p.gifts.length / PAGE));
  const page = Math.min(wanted, pages - 1);
  const shown = p.gifts.map((g, i) => ({ ...g, number: i + 1 })).slice(page * PAGE, (page + 1) * PAGE);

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
      {p.unlocked && <Fireworks show year={p.year} />}
      <div className="mb-8 pt-4 text-center">
        <h1 className="break-words text-5xl">{p.unlocked ? `Happy New Year, ${p.name}!` : `${p.name}’s wish box`}</h1>
        <p className="mt-3 text-lg text-mist">
          {p.unlocked ? "Tap a gift to open its card." : `Cards and names stay sealed until midnight on 1\u00a0January\u00a0${p.year}.`}
        </p>
      </div>
      {!p.unlocked && (
        <div className="mb-6">
          <Countdown to={p.unlockAt} onDone={refresh} />
        </div>
      )}
      <Scene theme={p.theme} open={p.unlocked} count={p.gifts.length}>
        {p.gifts.length === 0 && <p className="text-center">Share your link to get the first one.</p>}
        <ul className="mx-auto flex max-w-md flex-wrap justify-center gap-x-2 gap-y-3">
          {shown.map((g, i) => (
            <li key={g.id} className="gift-drop w-24" style={{ animationDelay: `${i * 0.09}s` }}>
              <button
                type="button"
                className="gift-hover flex w-full cursor-pointer flex-col items-center rounded-xl px-1 py-2 hover:bg-dusk"
                aria-label={`${GIFTS[g.type]}, gift ${g.number}${g.opened ? ", opened" : ""}`}
                onClick={() => setSelected(g)}
              >
                <Gift type={g.type} className={`w-16 ${g.opened ? "opacity-60" : ""}`} />
                <span className="mt-1">Gift {g.number}</span>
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
        <h2 className="mb-3 text-3xl">Share your box</h2>
        <ShareButtons slug={p.slug} />
      </section>
      <Settings />
      {selected && <GiftDialog key={selected.id} gift={selected} unlocked={p.unlocked} onClose={() => { setSelected(null); refresh(); }} />}
    </>
  );
}

function GiftDialog({ gift, unlocked, onClose }: { gift: OwnerGift & { number: number }; unlocked: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion();
  const [inside, setInside] = useState<OpenedGift | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => {
    ref.current?.showModal();
    if (!unlocked) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    // The gift shakes for at least a moment, then its card appears and unfolds.
    Promise.all([openGift(gift.id), new Promise((r) => setTimeout(r, still ? 0 : 900))])
      .then(([r]) => {
        if (!live) return;
        if (!r.ok) return setError(r.error);
        setInside(r.gift);
        music.chime();
        timer = setTimeout(() => {
          setOpen(true);
          music.play(r.gift.card.song);
        }, still ? 0 : 1300);
      })
      .catch(() => live && setError(OFFLINE));
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [gift.id, unlocked, still]);

  // Drawn inside the dialog, because the page behind it is covered.
  useEffect(() => {
    if (!inside || !canvas.current) return;
    const fire = confetti.create(canvas.current, { resize: true, disableForReducedMotion: true });
    fire({ particleCount: 70, spread: 100, startVelocity: 26, gravity: 0.7, ticks: 130, scalar: 0.8, origin: { y: 0.45 }, colors: ["#f6c453", "#ff8a5c", "#fff4e0", "#e8718a"] });
    return () => fire.reset();
  }, [inside]);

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
      className="m-auto w-[calc(100%-2rem)] max-w-md overflow-x-hidden rounded-3xl border border-gold/40 bg-panel p-0 text-cream backdrop:bg-night/85"
    >
      <canvas ref={canvas} className="pointer-events-none absolute inset-0 z-10 size-full" aria-hidden="true" />
      <div className="p-6 text-center">
        <h2 id="gift-title" className="text-3xl">
          {GIFTS[gift.type]}, gift {gift.number}
        </h2>
        <div className="my-5" aria-live="polite">
          {inside ? (
            <motion.div initial={still ? false : { scale: 0.3, y: 60, rotate: -10, opacity: 0 }} animate={{ scale: 1, y: 0, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 120, damping: 13 }}>
              <WishCard card={inside.card} open={open} message={inside.message} from={inside.senderName ? `From ${inside.senderName}` : "Anonymous"} className="mx-auto w-full max-w-80" />
            </motion.div>
          ) : (
            <>
              <Gift type={gift.type} className={`mx-auto my-8 w-36 ${unlocked && !error ? "gift-shake" : ""}`} />
              {error ? (
                <ErrorText>{error}</ErrorText>
              ) : (
                <p className="text-mist">{unlocked ? "Opening…" : "This card is sealed until midnight on New Year."}</p>
              )}
            </>
          )}
          {inside && error && <ErrorText>{error}</ErrorText>}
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
