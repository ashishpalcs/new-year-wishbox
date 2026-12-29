"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { createBox } from "@/app/actions";
import { BoxFields, type BoxDetails } from "@/components/BoxFields";
import { ErrorText, OFFLINE } from "@/components/ErrorText";
import { Icon } from "@/components/Icon";
import { SaveCode } from "@/components/SaveCode";
import { ShareBox } from "@/components/ShareBox";
import { Sheet } from "@/components/Sheet";
import { WishBox } from "@/components/WishBox";
import { useReady } from "@/lib/early";
import { sendBoxPreview } from "@/lib/link-preview";
import { PLAIN_LOOK, type Look } from "@/lib/options";
import { keepMine, useMine } from "@/lib/phone";
import { phoneZone, placeName, PLACES } from "@/lib/places";

type Created = { slug: string; code: string; name: string; look: Look; year: number; unlockAt: number; unlocked: boolean };
const never = () => () => {};

export function CreateForm() {
  const ready = useReady();
  const mine = useMine();
  const [another, setAnother] = useState(false);
  const [box, setBox] = useState<BoxDetails>({ name: "", greeting: "", look: PLAIN_LOOK });
  const [zone, setZone] = useState("");
  const [choosing, setChoosing] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Created | null>(null);
  const [pending, start] = useTransition();
  const phone = useSyncExternalStore(never, phoneZone, () => "Asia/Kolkata");
  const timezone = zone || phone;

  // The page stays in memory after it is left. The next person must not find this code on it.
  useLayoutEffect(
    () => () => {
      setCreated(null);
      setAnother(false);
      setChoosing(false);
    },
    [],
  );

  if (created) return <Ready {...created} />;
  if (mine.length && !another) {
    return (
      <div className="mx-auto max-w-md py-10 text-center">
        <WishBox look={PLAIN_LOOK} name={mine[0].name} className="mx-auto w-44" />
        <h1 className="mt-4 text-4xl">You already have a box on this phone</h1>
        <Link href="/my-box" className="btn mt-7 w-full">
          Go to my box
        </Link>
        <button type="button" className="link mt-3 min-h-11 px-4" onClick={() => setAnother(true)}>
          Make another box
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-center text-4xl sm:text-5xl">Make your wish box</h1>
      <form
        className="mt-2 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setError("");
          start(async () => {
            try {
              const r = await createBox({ ...box, timezone });
              if (!r.ok) return setError(r.error);
              keepMine({ slug: r.slug, code: r.code, name: r.name, year: r.year });
              setCreated({ ...r, look: box.look });
              window.scrollTo(0, 0);
            } catch {
              setError(OFFLINE);
            }
          });
        }}
      >
        <BoxFields value={box} onChange={setBox} />
        {error && <ErrorText>{error}</ErrorText>}
        <button className="btn w-full" disabled={pending || !ready}>
          {pending ? "Making your box…" : "Make my wish box"}
        </button>
        <p className="text-center text-mist">
          Opens at midnight, {placeName(timezone)} time.{" "}
          <button type="button" className="link min-h-11 px-1" onClick={() => setChoosing(true)}>
            Change
          </button>
        </p>
      </form>
      {choosing && (
        <Sheet title="Where will you be at midnight?" onClose={() => setChoosing(false)}>
          <div className="grid grid-cols-2 gap-1.5">
            {[...(PLACES.some(([z]) => z === phone) ? [] : [[phone, placeName(phone)]]), ...PLACES].map(([z, name]) => (
              <button
                key={z}
                type="button"
                aria-pressed={timezone === z}
                className={`flex min-h-12 cursor-pointer items-center justify-between gap-2 rounded-xl px-4 text-left font-semibold ${timezone === z ? "bg-gold text-night" : "bg-night hover:bg-dusk"}`}
                onClick={() => {
                  setZone(z);
                  setChoosing(false);
                }}
              >
                {name}
                {timezone === z && <Icon name="check" />}
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </div>
  );
}

function Ready(box: Created) {
  const [saved, setSaved] = useState(false);
  const [shown, setShown] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const share = useRef<HTMLHeadingElement>(null);

  const { slug, look, name, year, unlocked } = box;
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    // Drawn now, so it is there when the link is sent a minute later.
    void sendBoxPreview({ slug, look, name, year, unlocked });
    void import("canvas-confetti").then(({ default: confetti }) =>
      confetti({ particleCount: 90, spread: 100, startVelocity: 34, gravity: 0.8, ticks: 160, origin: { y: 0.3 }, disableForReducedMotion: true, colors: ["#f6c453", "#ff8a5c", "#fff4e0", "#e8718a"] }),
    ).catch(() => {});
  }, [slug, look, name, year, unlocked]);
  useEffect(() => {
    if (saved) share.current?.focus({ preventScroll: true });
  }, [saved]);

  return (
    <div className="mx-auto max-w-md text-center">
      <h1 ref={heading} tabIndex={-1} className="text-4xl outline-none sm:text-5xl">
        Your box is ready
      </h1>
      <WishBox look={look} name={name} className="mx-auto mt-1 w-44" />
      <section className="panel mt-5">
        {saved && !shown ? (
          <p className="flex items-center justify-between gap-3 text-left">
            <span className="flex items-center gap-2 font-semibold">
              <Icon name="check" className="text-gold" /> Private code saved
            </span>
            <button type="button" className="link min-h-11 shrink-0 whitespace-nowrap px-2" onClick={() => setShown(true)}>
              Show it
            </button>
          </p>
        ) : (
          <>
            <h2 className="mb-4 text-3xl">First, save your private code</h2>
            <SaveCode code={box.code} onSaved={saved ? undefined : () => setSaved(true)} />
          </>
        )}
      </section>
      {saved && (
        <section className="step mt-7">
          <h2 ref={share} tabIndex={-1} className="mb-4 text-3xl outline-none">
            Now ask for wishes
          </h2>
          <ShareBox box={{ ...box, lights: 0 }} />
          <Link href="/my-box" className="btn-quiet mt-3 w-full">
            Go to my box
          </Link>
        </section>
      )}
    </div>
  );
}
