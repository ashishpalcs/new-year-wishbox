"use client";

import Link from "next/link";
import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { CardReveal, type Revealed } from "@/components/CardReveal";
import { useOrigin } from "@/components/CopyButton";
import { DeleteCard } from "@/components/DeleteCard";
import { Envelope } from "@/components/Envelope";
import { Icon } from "@/components/Icon";
import { SharePanel } from "@/components/ShareBox";
import type { ShareTarget } from "@/components/ShareStudio";
import { useDraft } from "@/lib/draft";
import { LoadNote, useLoaded } from "@/lib/load";
import { music } from "@/lib/music";
import { freshPage, madeHere } from "@/lib/phone";
import { cardText } from "@/lib/share-text";
import { newYear } from "@/lib/unlock";

const never = () => () => {};
const loadStudio = () => import("@/components/ShareStudio").then((m) => m.ShareStudio);

/** What the receiver sees: a sealed envelope, and after a tap the card with its song. */
export function CardView({ wish, to, slug }: { wish: Revealed; to: string; slug: string }) {
  const [state, setState] = useState<"sealed" | "opening" | "open">("sealed");
  const [sharing, setSharing] = useState<ShareTarget | null>(null);
  const studio = useLoaded(loadStudio);
  const ShareStudio = studio.value;
  const { change } = useDraft("card");
  const link = `${useOrigin()}/c/${slug}`;
  const from = wish.senderName ?? "";
  // The sender, looking at their own card.
  const made = useSyncExternalStore(never, () => madeHere(slug), () => null);
  const source = { ...wish, kind: "card" as const, to, from, year: newYear() };
  useLayoutEffect(() => () => setSharing(null), []);

  if (state !== "open") {
    return (
      <div className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center gap-7 text-center">
        <h1 className="break-words text-4xl sm:text-5xl">{to ? `A New Year card for ${to}` : "A New Year card for you"}</h1>
        <button
          type="button"
          className="w-full max-w-80 cursor-pointer rounded-2xl"
          aria-label="Open the envelope"
          disabled={state === "opening"}
          onClick={() => {
            // This tap is also what lets the browser play sound.
            music.play(wish.card.song);
            setState("opening");
          }}
        >
          <Envelope card={wish.card} to={to} state={state} onDone={() => setState("open")} className="mx-auto w-full" />
        </button>
        <p className="text-lg text-mist">{state === "opening" ? "Opening…" : `From ${from}. Tap the seal to open it.`}</p>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-md">
      <h1 className="sr-only">{to ? `A New Year card for ${to}` : "A New Year card for you"}</h1>
      <CardReveal wish={wish} to={to} hold={1500} started />
      <div className="reveal-extras mt-8 space-y-3 text-center">
        {made ? (
          <>
            <p className="text-mist">You made this card.</p>
            <SharePanel label={to ? `Send it to ${to}` : "Send on WhatsApp"} text={cardText(link, to)} url={link} source={source} extra="picture" />
            <DeleteCard slug={slug} id={made} onDeleted={() => freshPage("/card")} />
          </>
        ) : (
          <>
            <Link href="/card" className="btn w-full" onClick={() => change({ to: from })}>
              Send one back
            </Link>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className="btn-quiet w-full gap-2 px-3"
                onClick={() => {
                  setSharing("status");
                  void studio.open();
                }}
              >
                <Icon name="status" className="text-gold" />
                WA Status
              </button>
              <button
                type="button"
                className="btn-quiet w-full gap-2 px-3"
                onClick={() => {
                  setSharing("story");
                  void studio.open();
                }}
              >
                <Icon name="instagram" className="text-gold" />
                Insta Story
              </button>
            </div>
            {sharing && !ShareStudio && <LoadNote state={studio.state} />}
            <p className="pt-3 text-mist">
              Want wishes that stay sealed till midnight?{" "}
              <Link href="/create" className="link inline-flex min-h-11 items-center text-cream">
                Make a wish box
              </Link>
            </p>
          </>
        )}
      </div>
      {sharing && ShareStudio && <ShareStudio source={source} caption={`${from} made me this New Year card: ${link}`} url={link} start={sharing} defaultWish onClose={() => setSharing(null)} />}
    </div>
  );
}
