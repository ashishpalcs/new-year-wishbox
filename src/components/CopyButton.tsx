"use client";

import { useState, useSyncExternalStore } from "react";
import { Icon } from "./Icon";

const never = () => () => {};
/** The site's own address, empty until the page runs in a browser. */
export const useOrigin = () => useSyncExternalStore(never, () => window.location.origin, () => "");

export function CopyButton({ text, label, className = "btn-quiet", onCopied, children }: { text: string; label: string; className?: string; onCopied?: () => void; children?: React.ReactNode }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setState("done");
            onCopied?.();
            setTimeout(() => setState("idle"), 2500);
          } catch {
            setState("failed");
          }
        }}
      >
        {children ?? <Icon name={state === "done" ? "check" : "copy"} />}
        <span aria-live="polite">{state === "done" ? "Copied" : label}</span>
      </button>
      {state === "failed" && (
        <input readOnly value={text} aria-label="Select this text to copy it" className="field basis-full text-base" autoFocus onFocus={(e) => e.target.select()} />
      )}
    </>
  );
}
