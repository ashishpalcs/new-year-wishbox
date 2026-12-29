"use client";

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import "@/app/media.css";
import { music } from "@/lib/music";
import { LIMITS } from "@/lib/options";
import { packVoice, RATE, resample, tidyVoice } from "@/lib/voice";
import { ErrorText } from "./ErrorText";
import { Icon } from "./Icon";
import { BARS, stopVoices, VoicePlayer } from "./VoicePlayer";

type Packed = Uint8Array<ArrayBuffer>;
const LONGEST = LIMITS.voiceSeconds;
const TROUBLE = {
  off: "The microphone is off for this site. You can still send your wish in words.",
  missing: "No microphone was found. You can still send your wish in words.",
  broken: "The microphone did not start. Try again, or send your wish in words.",
  silent: "We could not hear you. Hold the phone closer and try again.",
};
type Trouble = keyof typeof TROUBLE;
const WHY: Record<string, Trouble> = { NotAllowedError: "off", SecurityError: "off", NotFoundError: "missing" };

// Runs beside the page and hands over the sound, about 20 times a second.
const EAR = `registerProcessor("ear", class extends AudioWorkletProcessor {
  parts = [];
  process([[sound]]) {
    if (sound) this.parts.push(sound.slice());
    if (this.parts.length > 15) this.port.postMessage(this.parts.splice(0));
    return true;
  }
})`;

/** Call it inside a tap: iPhones wake their sound system only then. */
function microphone(hear: (sound: Float32Array) => void) {
  // It has to exist before the microphone is asked for, or some iPhones record a crackle.
  const ctx = new AudioContext();
  void ctx.resume().catch(() => {});
  let stream: MediaStream | undefined;
  let closed = false;
  const close = () => {
    closed = true;
    stream?.getTracks().forEach((t) => t.stop());
    if (ctx.state !== "closed") void ctx.close().catch(() => {});
  };
  const open = async () => {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (closed) return close(); // the friend has left while the phone was still asking
    const source = ctx.createMediaStreamSource(stream);
    let ear: AudioNode;
    try {
      const url = URL.createObjectURL(new Blob([EAR], { type: "text/javascript" }));
      await ctx.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url));
      const node = new AudioWorkletNode(ctx, "ear");
      node.port.onmessage = (e: MessageEvent<Float32Array[]>) => e.data.forEach(hear);
      ear = node;
    } catch {
      if (closed) return;
      // Old phones and some in-app browsers have no worklets.
      const node = ctx.createScriptProcessor(4096, 1, 1);
      node.onaudioprocess = (e) => hear(e.inputBuffer.getChannelData(0).slice());
      ear = node;
    }
    source.connect(ear).connect(ctx.destination);
  };
  return { rate: ctx.sampleRate, open, close };
}

type Take = { level: number; seconds: number; finish: () => void; cancel: () => void };
/** One recording, from the tap until the voice is packed. The microphone is always let go before anything else happens. */
function startTake(onStart: () => void, onStop: () => void, onEnd: (voice: Packed | null, trouble: Trouble | null) => void): Take {
  const parts: Float32Array[] = [];
  let count = 0;
  let loudest = 0.02;
  let over = false;
  let left = false;
  let guard: ReturnType<typeof setTimeout> | undefined;
  let mic: ReturnType<typeof microphone> | undefined;

  const release = () => {
    over = true;
    clearTimeout(guard);
    mic?.close();
    document.removeEventListener("visibilitychange", hidden);
    music.hidden(document.hidden);
    music.duck(false);
  };
  const fail = (trouble: Trouble) => {
    if (over) return;
    release();
    onEnd(null, trouble);
  };
  const finish = async () => {
    if (over) return;
    release();
    if (!count || !mic) return onEnd(null, null); // stopped before it began
    onStop();
    await new Promise((done) => setTimeout(done, 40)); // lets the page show it before the phone starts to calculate
    let voice: Packed | null = null;
    let trouble: Trouble = "silent";
    try {
      const sound = new Float32Array(count);
      let at = 0;
      for (const part of parts) {
        sound.set(part, at);
        at += part.length;
      }
      const clean = tidyVoice(resample(sound, mic.rate, RATE));
      voice = clean && packVoice(clean);
    } catch {
      trouble = "broken";
    }
    if (!left) onEnd(voice, voice ? null : trouble);
  };
  const hidden = () => document.hidden && void finish();
  const hear = (sound: Float32Array) => {
    if (over || !mic) return;
    if (!count) {
      onStart();
      // Counts by the clock as well, in case a phone call stops the sound halfway.
      clearTimeout(guard);
      guard = setTimeout(finish, (LONGEST + 2) * 1000);
      document.addEventListener("visibilitychange", hidden);
    }
    parts.push(sound);
    count += sound.length;
    let sum = 0;
    for (const s of sound) sum += s * s;
    const now = Math.sqrt(sum / sound.length);
    loudest = Math.max(loudest * 0.999, now);
    take.level = (now / loudest) ** 0.6;
    take.seconds = count / mic.rate;
    if (take.seconds >= LONGEST) void finish();
  };
  const take: Take = {
    level: 0,
    seconds: 0,
    finish,
    cancel: () => {
      left = true;
      if (!over) release();
    },
  };

  stopVoices();
  // Silence, because the microphone would hear the music as well.
  music.duck(true);
  music.hidden(true);
  try {
    mic = microphone(hear);
    mic.open().then(
      () => (guard ??= setTimeout(() => fail("broken"), 6000)),
      (e) => fail(WHY[(e as DOMException)?.name] ?? "broken"),
    );
  } catch {
    setTimeout(() => fail("broken"));
  }
  return take;
}

/**
 * While something is still being made ready, the form's own button waits for it and then
 * goes on by itself. So a wish is never sent without its photo or its voice.
 */
export function useHeldSend(root: React.RefObject<HTMLElement | null>, busy: boolean, ok: boolean, onTap?: () => void) {
  const held = useRef<{ button: HTMLButtonElement; at: number } | null>(null);
  const tapped = useEffectEvent(() => onTap?.());
  useEffect(() => {
    if (!busy) {
      const send = held.current;
      held.current = null;
      if (send && ok && performance.now() - send.at < 10_000) send.button.click();
      return;
    }
    const click = (e: MouseEvent) => {
      const button = e.target instanceof Element ? e.target.closest("button, a, label") : null;
      if (!button || root.current?.contains(button)) return;
      if (button instanceof HTMLButtonElement && button.type === "submit" && button.form?.contains(root.current)) {
        e.preventDefault();
        held.current = { button, at: performance.now() };
      }
      tapped();
    };
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, [root, busy, ok]);
}

const never = () => () => {};
const canRecord = () => !!navigator.mediaDevices?.getUserMedia && typeof AudioContext === "function";

/** An optional wish in the friend's own voice. Shows nothing where the browser cannot record. */
export function VoiceRecorder({ value, onChange }: { value: Packed | null; onChange: (value: Packed | null) => void }) {
  const able = useSyncExternalStore(never, canRecord, () => false);
  const [phase, setPhase] = useState<"idle" | "asking" | "recording" | "packing">("idle");
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const [left, setLeft] = useState(LONGEST);
  const root = useRef<HTMLDivElement>(null);
  const halo = useRef<HTMLSpanElement>(null);
  const wave = useRef<HTMLSpanElement>(null);
  const take = useRef<Take | null>(null);
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange; // it may be another one by the time the wish is spoken
  });

  const busy = phase !== "idle";
  useHeldSend(root, busy, !trouble, () => take.current?.finish());

  // Leaving the page lets go of the microphone.
  useEffect(
    () => () => {
      take.current?.cancel();
      setPhase("idle");
    },
    [],
  );

  const record = () => {
    setTrouble(null);
    setLeft(LONGEST);
    setPhase("asking");
    take.current = startTake(
      () => setPhase("recording"),
      () => setPhase("packing"),
      (voice, why) => {
        take.current = null;
        setTrouble(why);
        setPhase("idle");
        if (voice) change.current(voice);
      },
    );
  };

  // The live picture of the voice is moved directly, without asking React 60 times a second.
  useEffect(() => {
    if (phase !== "recording") return;
    const bars = [...(wave.current?.children ?? [])] as HTMLElement[];
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let level = 0;
    let highest = 0;
    let bar = -1;
    let frame = 0;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      const now = take.current;
      if (!now) return;
      level += (now.level - level) * (now.level > level ? 0.45 : 0.14);
      const at = Math.min(BARS - 1, Math.floor((now.seconds / LONGEST) * BARS));
      if (at !== bar) {
        bar = at;
        highest = 0;
      }
      highest = Math.max(highest, level);
      bars[at].dataset.on = "true";
      bars[at].style.transform = `scaleY(${0.08 + 0.92 * highest})`;
      if (halo.current && !still) halo.current.style.transform = `scale(${1 + 0.55 * level})`;
      setLeft(Math.ceil(LONGEST - now.seconds));
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  // The button that was tapped is gone afterwards, so the keyboard moves on to the next one.
  const shown = busy ? phase : value ? "done" : "idle";
  const before = useRef(shown);
  useEffect(() => {
    if (before.current !== shown && document.activeElement === document.body) root.current?.querySelector("button")?.focus({ preventScroll: true });
    before.current = shown;
  }, [shown]);

  if (!able) return null;
  return (
    <div ref={root}>
      {busy ? (
        <>
          <div className="take flex min-h-18 items-center gap-3 rounded-full py-2 pl-2 pr-5">
            <button type="button" className="relative size-14 shrink-0 cursor-pointer rounded-full" aria-label={phase === "asking" ? "Cancel" : "Stop recording"} disabled={phase === "packing"} onClick={() => take.current?.finish()}>
              <span ref={halo} className="absolute inset-0 rounded-full bg-[#d8402f]/45" />
              <span className="take-stop absolute inset-0 flex items-center justify-center rounded-full text-cream" data-calm={phase === "asking"}>
                <Icon name={phase === "asking" ? "close" : "stop"} className={phase === "asking" ? "size-8" : "size-11"} />
              </span>
            </button>
            <span ref={wave} className="wave text-gold" data-live data-waiting={phase !== "recording"} aria-hidden="true">
              {Array.from({ length: BARS }, (_, i) => (
                <i key={i} />
              ))}
            </span>
            <span className={`w-9 text-right font-display text-3xl ${left > 3 ? "text-gold" : "text-[#ff9b7d]"}`} aria-hidden="true">
              {phase === "recording" && left}
            </span>
          </div>
          <p key={phase} role="status" className={`flex min-h-12 items-center justify-center pt-1 text-center text-mist ${phase === "recording" ? "" : "take-late"}`}>
            {phase === "asking" ? "If your phone asks, tap Allow." : phase === "recording" ? "Speak now, then tap stop." : "One moment…"}
          </p>
        </>
      ) : value ? (
        <>
          {/* As tall as while recording, so that the buttons below stay in place. */}
          <VoicePlayer source={value} label="Your voice wish" className="py-1.5" />
          <div className="flex justify-center gap-x-4 pt-1">
            <button type="button" className="link min-h-11 px-3" onClick={record}>
              Record again
            </button>
            <button type="button" className="link min-h-11 px-3" onClick={() => onChange(null)}>
              Remove
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="btn-quiet w-full gap-2" onClick={record}>
          <Icon name="mic" /> Say it in your voice
        </button>
      )}
      {trouble && (
        <div className="mt-2 text-center">
          <ErrorText>{TROUBLE[trouble]}</ErrorText>
        </div>
      )}
    </div>
  );
}
