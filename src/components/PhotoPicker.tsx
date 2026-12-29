"use client";

import { useEffect, useId, useRef, useState } from "react";
import { shrinkPhoto } from "@/lib/photo";
import { ErrorText } from "./ErrorText";
import { Icon } from "./Icon";
import { PhotoPrint } from "./PhotoPrint";
import { useHeldSend } from "./VoiceRecorder";

type Photo = Uint8Array<ArrayBuffer> | null;
const PATIENCE = 15_000;

/** An optional photo. Only the small copy is kept, never the original. */
export function PhotoPicker({ value, onChange }: { value: Photo; onChange: (value: Photo) => void }) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const job = useRef(0);
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange; // it may be another one by the time the photo is ready
  });
  const [state, setState] = useState<"" | "busy" | "failed">("");
  const busy = state === "busy";
  useHeldSend(root, busy, state !== "failed");

  // Whoever leaves the page has changed their mind about a photo that is not ready yet.
  useEffect(
    () => () => {
      job.current++;
      setState("");
    },
    [],
  );

  const pick = async (file: File | undefined) => {
    if (!file) return;
    const mine = ++job.current;
    setState("busy");
    // Some phones never answer when a photo is too much for them. The wish must not wait for that.
    const late = new Promise<null>((done) => setTimeout(done, PATIENCE, null));
    const photo = await Promise.race([shrinkPhoto(file).catch(() => null), late]);
    if (job.current !== mine) return;
    if (photo) change.current(photo);
    setState(photo ? "" : "failed");
  };

  return (
    <div ref={root}>
      {/* The extra word brings the camera back to the menu of Android 14 and later. Emptied first, so that the same photo can be chosen again. */}
      <input ref={input} id={id} type="file" accept="image/*,android/allowCamera" className="peer sr-only" disabled={busy} onClick={(e) => (e.currentTarget.value = "")} onChange={(e) => pick(e.target.files?.[0])} />
      {value ? (
        <div className="flex items-center gap-4 rounded-2xl bg-night p-4 peer-focus-visible:outline-3 peer-focus-visible:outline-gold">
          <PhotoPrint source={value} alt="Your photo" className="w-28 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <label htmlFor={id} className="btn-quiet px-2">
              {busy ? "One moment…" : "Change"}
            </label>
            <button
              type="button"
              className="link min-h-11"
              onClick={() => {
                onChange(null);
                input.current?.focus({ preventScroll: true }); // this button is about to go
              }}
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <label htmlFor={id} className="btn-quiet w-full gap-2 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-gold">
          <Icon name="camera" className={busy ? "animate-pulse" : ""} />
          {busy ? "Getting your photo ready…" : "Add a photo"}
        </label>
      )}
      {state === "failed" && (
        <div className="mt-2 text-center">
          <ErrorText>This photo did not work. Try another one.</ErrorText>
        </div>
      )}
      <span className="sr-only" role="status">
        {busy && "Getting your photo ready."}
      </span>
    </div>
  );
}
