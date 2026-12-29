"use client";

import { codeNote, whatsapp } from "@/lib/share-text";
import { CopyButton, useOrigin } from "./CopyButton";
import { Icon } from "./Icon";

/** The private code, and ways to keep it. `onSaved` runs when any of them is used. */
export function SaveCode({ code, onSaved }: { code: string; onSaved?: () => void }) {
  const note = codeNote(`${useOrigin()}/open#${code}`);
  return (
    <div className="space-y-4">
      <p data-testid="code" className="select-all rounded-2xl bg-night px-2 py-4 text-center text-2xl font-semibold tracking-wider text-gold">
        {code}
      </p>
      <p className="text-mist">This is the only way back in from another phone, and we cannot recover it. Whoever has it can read your wishes.</p>
      <a className="btn w-full" href={whatsapp(note)} target="_blank" rel="noreferrer" onClick={onSaved}>
        <Icon name="whatsapp" className="mr-2 size-6" />
        Send it to myself
      </a>
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
        <CopyButton text={note} label="Copy it" className="btn-quiet gap-2" onCopied={onSaved} />
        {onSaved && (
          <button type="button" className="link min-h-12 px-3" onClick={onSaved}>
            I wrote it down
          </button>
        )}
      </div>
    </div>
  );
}
