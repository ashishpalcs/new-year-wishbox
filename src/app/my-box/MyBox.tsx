"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { BoxDetails } from "@/components/BoxFields";
import { isStill } from "@/components/CardReveal";
import { Countdown } from "@/components/Countdown";
import { Fortune } from "@/components/Fortune";
import { Gift } from "@/components/Gift";
import { Icon } from "@/components/Icon";
import { Midnight } from "@/components/Midnight";
import { Scene } from "@/components/Scene";
import { ShareBox } from "@/components/ShareBox";
import { googleCalendar } from "@/lib/calendar";
import { sendBoxPreview } from "@/lib/link-preview";
import { LoadNote, useLoaded } from "@/lib/load";
import { GIFTS } from "@/lib/options";
import { freshPage, isIos, recall, remember } from "@/lib/phone";
import { sky } from "@/lib/sky";
import type { OwnerGift } from "@/lib/store";
import { Settings } from "./Settings";
import { Story } from "./Story";

const loadStudio = () => import("@/components/ShareStudio").then((m) => m.ShareStudio);

const PAGE = 24;
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const never = () => () => {};

export type Owned = BoxDetails & { slug: string; unlockAt: number; year: number; unlocked: boolean; gifts: OwnerGift[]; /** The box has its own link preview. */ drawn: boolean };

export function MyBox(p: Owned) {
  const { slug, unlockAt, year } = p;
  const [box, setBox] = useState<BoxDetails>({ name: p.name, greeting: p.greeting, look: p.look });
  const [{ unlocked, gifts }, setNow] = useState({ unlocked: p.unlocked, gifts: p.gifts });
  const [zero, setZero] = useState(false);
  const [reading, setReading] = useState<string | null>(null);
  const [thanking, setThanking] = useState(false);
  const studio = useLoaded(loadStudio);
  const ShareStudio = studio.value;
  const [replay, setReplay] = useState(0);
  const [pages, setPages] = useState(1);
  const { name, look } = box;
  const left = gifts.filter((g) => !g.opened);
  const fresh = useFresh(slug, gifts.length);

  // The page stays in memory after it is left. Open cards should not.
  useLayoutEffect(
    () => () => {
      setReading(null);
      setThanking(false);
    },
    [],
  );

  const busy = reading !== null;
  const refresh = useCallback(async () => {
    try {
      const r = await fetch("/api/my-box", { cache: "no-store", signal: AbortSignal.timeout?.(8000) });
      if (r.status === 401) return freshPage("/open"); // signed out or deleted in another window
      if (!r.ok) return;
      const now = await r.json();
      if (now.slug !== slug) return freshPage("/my-box"); // another box was opened in another window
      // This answer may be older than a gift that was opened meanwhile.
      setNow((known) => ({ ...now, gifts: now.gifts.map((g: OwnerGift) => ({ ...g, opened: g.opened || known.gifts.some((k) => k.id === g.id && k.opened) })) }));
    } catch {
      // No signal. The page stays as it is and asks again later.
    }
  }, [slug]);
  // New gifts appear while the page is being looked at.
  useEffect(() => {
    if (busy) return;
    const check = () => {
      if (document.visibilityState === "visible" && navigator.onLine) void refresh();
    };
    check();
    const t = setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", check);
    };
  }, [refresh, busy]);
  // At midnight the server says when the gifts may be opened. Every owner asks at a slightly different moment.
  useEffect(() => {
    if (!zero || unlocked) return;
    const waits = [Math.random() * 3000, 2000, 3000, 5000, 10_000];
    let t: ReturnType<typeof setTimeout>;
    let live = true;
    const ask = (n: number) => {
      t = setTimeout(async () => {
        await refresh();
        if (live) ask(n + 1);
      }, waits[n] ?? 20_000);
    };
    ask(0);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [zero, unlocked, refresh]);

  // Boxes from before link previews existed get theirs now.
  const { drawn } = p;
  const first = useRef({ slug, look, name, year, unlocked });
  useEffect(() => {
    if (!drawn) void sendBoxPreview(first.current);
  }, [drawn]);

  // Whoever comes after midnight still gets the fireworks, once.
  useEffect(() => {
    if (!unlocked || recall(`seen_${slug}`) === year) return;
    remember(`seen_${slug}`, year);
    if (zero) return; // they have just had the whole show
    const t = setTimeout(() => sky.show(year), 700);
    return () => clearTimeout(t);
  }, [unlocked, zero, slug, year]);

  const openNext = () => left[0] && setReading(left[0].id);
  return (
    <>
      <div className="text-center">
        <h1 className="break-words text-4xl sm:text-5xl">{unlocked ? `Happy New Year, ${name}!` : `${name}’s wish box`}</h1>
        {!unlocked && (
          <div className="mt-4">
            <Countdown to={unlockAt} onDone={() => setZero(true)} />
          </div>
        )}
      </div>

      <Scene look={look} name={name} open={unlocked} lights={gifts.length} size="big">
        <div className="text-center" aria-live="polite">
          <p className="gift-count">{gifts.length ? `${plural(gifts.length, "gift")} inside` : "No gifts yet"}</p>
          {fresh > 0 && !unlocked && <p className="text-mist">{fresh} new since you last looked</p>}
        </div>
        {unlocked && left.length > 0 && (
          <div className="mx-auto mt-4 max-w-md text-center">
            <button type="button" className="btn w-full" onClick={openNext}>
              {left.length === gifts.length ? "Open the first gift" : "Open the next gift"}
            </button>
            {left.length < gifts.length && <p className="mt-2 text-mist">{left.length} left to open</p>}
          </div>
        )}
        {unlocked && gifts.length > 0 && !left.length && (
          <div className="mx-auto mt-3 max-w-md space-y-3 text-center">
            <p className="text-lg">{gifts.length === 1 ? "One wish, all yours." : `${gifts.length} wishes, all yours.`}</p>
            <button type="button" className="btn w-full" onClick={() => { setThanking(true); void studio.open(); }}>
              Thank everyone on Status / Story
            </button>
            {thanking && !ShareStudio && <LoadNote state={studio.state} />}
            <Link href="/my-box/book" className="btn-quiet w-full">
              Keep or share my wishes
            </Link>
          </div>
        )}
      </Scene>

      <div className="mx-auto max-w-md">
        {!unlocked && (
          <div className="mt-2">
            <ShareBox box={{ slug, name, look, lights: gifts.length, year, unlockAt, unlocked }} label="Ask friends for a wish" />
            <Remind at={unlockAt} />
          </div>
        )}
        {gifts.length > 0 ? (
          <>
            <ul className="mt-8 grid grid-cols-4 gap-1.5">
              {gifts.slice(0, pages * PAGE).map((g, i) => (
                <li key={g.id}>
                  <GiftButton gift={g} number={i + 1} unlocked={unlocked} onOpen={() => setReading(g.id)} />
                </li>
              ))}
            </ul>
            {gifts.length > pages * PAGE && (
              <button type="button" className="btn-quiet mx-auto mt-4 flex" onClick={() => setPages(pages + 1)}>
                Show more
              </button>
            )}
          </>
        ) : (
          !unlocked && (
            <p className="mt-6 text-center text-mist">
              Light the first lantern yourself:{" "}
              <Link href={`/b/${slug}`} className="link text-cream">
                write to your future self
              </Link>
            </p>
          )
        )}
        {!unlocked && (
          <div className="mt-12">
            <Fortune />
          </div>
        )}
        {unlocked && (
          <details className="mt-10">
            <summary className="link mx-auto block w-fit min-h-11 content-center px-3">Ask for more wishes</summary>
            <div className="mt-3">
              <ShareBox box={{ slug, name, look, lights: gifts.length, year, unlockAt, unlocked }} />
            </div>
          </details>
        )}
        <div className="mt-10 flex flex-wrap justify-center gap-x-4">
          {unlocked && (
            <button type="button" className="link min-h-11 px-2" onClick={() => setReplay(replay + 1)}>
              Play midnight again
            </button>
          )}
          <Settings
            slug={slug}
            year={year}
            box={box}
            onChanged={(next) => {
              setBox(next);
              void sendBoxPreview({ slug, ...next, year, unlocked });
            }}
          />
        </div>
      </div>

      {(!p.unlocked || replay > 0) && (
        <Midnight to={unlockAt} year={year} look={look} name={name} lights={gifts.length} replay={replay} quiet={busy} onZero={() => setZero(true)}>
          <p className="font-display text-4xl">Happy New Year, {name}!</p>
          {unlocked ? (
            left.length > 0 && (
              <button type="button" className="btn mt-5" onClick={openNext}>
                {left.length === gifts.length ? "Open the first gift" : "Open the next gift"}
              </button>
            )
          ) : (
            <p className="mt-4 text-mist">Opening your box…</p>
          )}
        </Midnight>
      )}
      {reading && (
        <Story
          gifts={gifts}
          first={reading}
          owner={name}
          year={year}
          onOpened={(id) => setNow((n) => ({ ...n, gifts: n.gifts.map((g) => (g.id === id ? { ...g, opened: true } : g)) }))}
          onDeleted={(id) => setNow((n) => ({ ...n, gifts: n.gifts.filter((g) => g.id !== id) }))}
          onClose={() => setReading(null)}
        />
      )}
      {thanking && ShareStudio && (
        <ShareStudio
          source={{ kind: "thanks", look, name, year, lights: gifts.length }}
          caption={`Happy New Year ${year}! Thank you for the wishes in my box. ${location.origin}/b/${slug}`}
          url={`${location.origin}/b/${slug}`}
          onClose={() => setThanking(false)}
        />
      )}
    </>
  );
}

/** How many gifts came since the last visit from this phone. */
const before = new Map<string, number>();
function useFresh(slug: string, total: number) {
  const last = useSyncExternalStore(
    never,
    () => {
      if (!before.has(slug)) before.set(slug, recall<number>(`count_${slug}`) ?? 0);
      return before.get(slug)!;
    },
    () => 0,
  );
  useEffect(() => {
    remember(`count_${slug}`, total);
  }, [slug, total]);
  return last ? total - last : 0;
}

function GiftButton({ gift, number, unlocked, onOpen }: { gift: OwnerGift; number: number; unlocked: boolean; onOpen: () => void }) {
  const [refused, setRefused] = useState(false);
  useEffect(() => {
    if (!refused) return;
    const t = setTimeout(() => setRefused(false), 2000);
    return () => clearTimeout(t);
  }, [refused]);
  return (
    <button
      type="button"
      className="gift-hover relative flex w-full cursor-pointer flex-col items-center rounded-2xl px-1 py-2.5 hover:bg-dusk"
      aria-label={`${GIFTS[gift.type] ?? "Gift"}, gift ${number}${gift.opened ? ", opened" : ""}`}
      onClick={() => {
        if (unlocked) return onOpen();
        setRefused(true);
        if (!isStill()) navigator.vibrate?.(40);
      }}
    >
      <Gift type={gift.type} className={`w-16 ${gift.opened ? "opacity-55" : ""}`} />
      {gift.opened && <Icon name="check" className="absolute right-2 top-1.5 size-4 text-gold" />}
      <span className={refused ? "absolute inset-x-0 bottom-0 rounded-lg bg-night/90 py-1 text-sm font-semibold leading-tight text-gold" : "sr-only"} aria-live="polite">
        {refused && "Not until midnight"}
      </span>
    </button>
  );
}

/** Midnight in the phone's own calendar, which rings even when the browser is closed. */
function Remind({ at }: { at: number }) {
  const href = useSyncExternalStore(
    never,
    () => (isIos() ? `/api/reminder?at=${at}` : googleCalendar({ title: "Open my wish box", details: `Your wish box opens at midnight: ${location.origin}/my-box`, at })),
    () => undefined,
  );
  return (
    <a href={href} target="_blank" rel="noreferrer" className="link mx-auto mt-2 flex min-h-11 w-fit items-center gap-2 px-3">
      <Icon name="bell" className="text-gold" />
      Remind me at midnight
    </a>
  );
}
