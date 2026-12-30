"use client";

import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { LoadNote, useLoaded } from "@/lib/load";
import type { Look } from "@/lib/options";
import type { PosterSource } from "@/lib/poster/types";
import { boxText, whatsapp } from "@/lib/share-text";
import { CopyButton, useOrigin } from "./CopyButton";
import { Icon, type IconName } from "./Icon";
import type { ShareTarget } from "./ShareStudio";
import { Sheet } from "./Sheet";

const loadStudio = () => import("./ShareStudio").then((m) => m.ShareStudio);
const loadQrCode = () => import("./QrCode").then((m) => m.QrCode);
const never = () => () => {};
const DAY = 24 * 60 * 60_000;

/** One gold button that sends the link on WhatsApp, and four small ones for Status, Story, link, and QR/picture. */
export function SharePanel({ label, text, url, source, extra, defaultWish }: { label: string; text: string; url: string; source: PosterSource; /** The fourth small button. */ extra: "qr" | "picture"; defaultWish?: boolean }) {
  const [view, setView] = useState<ShareTarget | "qr" | null>(null);
  const studio = useLoaded(loadStudio);
  const qrCode = useLoaded(loadQrCode);
  const [ShareStudio, QrCode] = [studio.value, qrCode.value];
  // The page stays in memory when it is left; its windows should not.
  useLayoutEffect(() => () => setView(null), []);
  const small = "flex min-h-16 sm:min-h-18 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl bg-panel px-1.5 text-center text-sm font-semibold hover:bg-dusk";
  const button = (to: ShareTarget | "qr", icon: IconName, name: string) => (
    <button
      type="button"
      className={small}
      onClick={() => {
        setView(to);
        void (to === "qr" ? qrCode : studio).open();
      }}
    >
      <Icon name={icon} className="size-6 text-gold" />
      {name}
    </button>
  );
  return (
    <div className="space-y-3">
      <a className="btn w-full" href={whatsapp(text)} target="_blank" rel="noreferrer">
        <Icon name="whatsapp" className="mr-2 size-6" />
        {label}
      </a>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {button("status", "status", "WA Status")}
        {button("story", "instagram", "Insta Story")}
        <CopyButton text={url} label="Copy link" className={small}>
          <Icon name="link" className="size-6 text-gold" />
        </CopyButton>
        {extra === "qr" ? button("qr", "qr", "QR code") : button("chat", "camera", "As a picture")}
      </div>
      {(view === "status" || view === "story" || view === "chat") && (ShareStudio ? <ShareStudio source={source} caption={text} url={url} start={view} defaultWish={defaultWish} onClose={() => setView(null)} /> : <LoadNote state={studio.state} />)}
      {view === "qr" && !QrCode && <LoadNote state={qrCode.state} />}
      {view === "qr" && QrCode && (
        <Sheet title="Scan to leave a wish" onClose={() => setView(null)}>
          <QrCode text={url} className="mx-auto w-full max-w-72" />
          <p className="mt-4 text-center text-mist">Friends beside you can point their camera here.</p>
        </Sheet>
      )}
    </div>
  );
}

export type Shared = { slug: string; name: string; look: Look; lights: number; year: number; unlockAt: number; unlocked: boolean };

/** Everything the owner needs to ask friends for wishes. */
export function ShareBox({ box, label = "Share on WhatsApp" }: { box: Shared; label?: string }) {
  const url = `${useOrigin()}/b/${box.slug}`;
  const lastDay = useSyncExternalStore(never, () => Date.now() > box.unlockAt - DAY, () => false);
  return (
    <SharePanel
      label={label}
      text={boxText(url, box.year, box.unlocked ? "open" : lastDay ? "today" : "early")}
      url={url}
      source={{ kind: "box", look: box.look, name: box.name, year: box.year, lights: box.lights, open: box.unlocked }}
      extra="qr"
    />
  );
}
