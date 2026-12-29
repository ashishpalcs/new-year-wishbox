"use client";

import { useState, useSyncExternalStore } from "react";

const never = () => () => {};
export const useOrigin = () => useSyncExternalStore(never, () => window.location.origin, () => "");

export function CopyButton({ text, label, className = "btn-quiet" }: { text: string; label: string; className?: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setState("done");
        } catch {
          setState("failed");
        }
        setTimeout(() => setState("idle"), 2500);
      }}
    >
      <span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Select the text to copy it" : label}</span>
    </button>
  );
}

export const whatsapp = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;

export function ShareButtons({ slug }: { slug: string }) {
  const url = `${useOrigin()}/b/${slug}`;
  const canShare = useSyncExternalStore(never, () => "share" in navigator, () => false);
  const text = "Leave a New Year gift in my wish box. I can't read the messages until midnight!";
  return (
    <div className="space-y-3">
      <p className="select-all break-all rounded-xl bg-night px-4 py-3">{url}</p>
      <div className="flex flex-wrap gap-3">
        <a className="btn" href={whatsapp(`${text} ${url}`)} target="_blank" rel="noreferrer">
          Share on WhatsApp
        </a>
        <CopyButton text={url} label="Copy link" />
        {canShare && (
          <button type="button" className="btn-quiet" onClick={() => navigator.share({ text, url }).catch(() => {})}>
            More ways to share
          </button>
        )}
      </div>
    </div>
  );
}
