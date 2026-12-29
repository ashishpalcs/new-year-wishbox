"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import "@/app/media.css";
import { music } from "@/lib/music";
import { peaks, resample, unpackVoice } from "@/lib/voice";
import { Icon } from "./Icon";

type Voice = ReturnType<typeof unpackVoice>;
/** How many bars a waveform has. */
export const BARS = 30;

let speakers: AudioContext | undefined;
let stopNow: (() => void) | undefined;
/** Only one voice is heard at a time, and none while the microphone listens. */
export const stopVoices = () => stopNow?.();

/** Call it inside a tap: phones allow sound only then. */
function wake() {
  if (!speakers) {
    const ctx = (speakers = new AudioContext());
    // A phone call takes the sound away at any moment.
    ctx.addEventListener("statechange", () => ctx.state === "interrupted" && stopVoices());
    document.addEventListener("visibilitychange", () => document.hidden && stopVoices());
  }
  void speakers.resume().catch(() => {});
  return speakers;
}
/** An idle phone should not keep its speaker awake. */
const rest = () => void setTimeout(() => !stopNow && speakers?.suspend().catch(() => {}), 400);

// An iPhone whose ring switch is off mutes web pages, unless the page says that this sound is wanted.
const session = () => (navigator as { audioSession?: { type: string } }).audioSession;

const ready = new WeakMap<Voice, AudioBuffer>();
function toBuffer(ctx: AudioContext, voice: Voice) {
  let buffer = ready.get(voice);
  if (!buffer) {
    // Browsers raise a sample rate by joining the dots, which sounds thin. This step is smooth.
    const samples = resample(voice.samples, voice.rate, voice.rate * 2);
    buffer = ctx.createBuffer(1, samples.length, voice.rate * 2);
    buffer.copyToChannel(samples, 0);
    ready.set(voice, buffer);
  }
  return buffer;
}

/** Plays a voice from some second on. `onMove` hears where it is, `onStop` where it stopped. */
function play(voice: Voice, from: number, onMove: (at: number) => void, onStop: (at: number) => void) {
  const ctx = wake();
  stopVoices();
  const node = ctx.createBufferSource();
  const level = ctx.createGain();
  node.buffer = toBuffer(ctx, voice);
  node.connect(level).connect(ctx.destination);
  const phone = session();
  const type = phone?.type;
  if (phone) phone.type = "playback";
  music.duck(true);

  const asked = performance.now();
  const start = ctx.currentTime + 0.05;
  const now = () => Math.min(voice.seconds, from + Math.max(0, ctx.currentTime - start));
  let frame = 0;
  const stop = (at: number) => {
    if (stopNow !== stopHere) return;
    stopNow = undefined;
    cancelAnimationFrame(frame);
    node.onended = null;
    level.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
    node.stop(ctx.currentTime + 0.1);
    if (phone && type) phone.type = type;
    music.duck(false);
    rest();
    onStop(at);
  };
  const stopHere = () => stop(now());
  stopNow = stopHere;
  node.onended = () => stop(0);
  node.start(start, from);
  const tick = () => {
    // Some browsers never wake the speaker. The button must not pretend that it plays.
    if (ctx.state !== "running" && performance.now() - asked > 3000) return stopHere();
    onMove(now());
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return stopHere;
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** A spoken wish. `source` is an address or the packed voice itself, `label` says whose voice it is. */
export function VoicePlayer({ source, label, className = "" }: { source: string | Uint8Array<ArrayBuffer>; label: string; className?: string }) {
  const given = useMemo(() => (typeof source === "string" ? undefined : unpackVoice(source)), [source]);
  const [loaded, setLoaded] = useState<{ source: string; tries: number; voice: Voice }>();
  const [tries, setTries] = useState(0);
  const [waiting, setWaiting] = useState(false); // tapped before the voice had arrived
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const stop = useRef<() => void>(undefined);

  const voice = given ?? (loaded?.source === source && loaded.tries === tries ? loaded.voice : undefined);
  const failed = voice?.seconds === 0;
  const bars = useMemo(() => (voice?.seconds ? peaks(voice.samples, BARS) : undefined), [voice]);

  const start = (v: Voice, from: number) => {
    let shown = -1;
    stop.current = play(
      v,
      from,
      (now) => {
        const step = Math.floor((now / v.seconds) * BARS * 2);
        if (step !== shown) setAt(now);
        shown = step;
      },
      (now) => {
        setPlaying(false);
        setAt(now);
      },
    );
    setPlaying(true);
  };

  const arrived = useEffectEvent((from: string, v: Voice) => {
    setLoaded({ source: from, tries, voice: v });
    setWaiting(false);
    if (!waiting) return;
    if (v.seconds) start(v, 0);
    else rest();
  });
  useEffect(() => {
    if (typeof source !== "string") return;
    let live = true;
    const request = new AbortController();
    const slow = setTimeout(() => request.abort(), 25_000);
    fetch(source, { cache: tries ? "reload" : "force-cache", signal: request.signal })
      .then(async (r) => (r.ok ? new Uint8Array(await r.arrayBuffer()) : new Uint8Array(0)))
      .catch(() => new Uint8Array(0))
      .then((bytes) => {
        clearTimeout(slow);
        if (live) arrived(source, unpackVoice(bytes));
      });
    return () => {
      live = false;
      clearTimeout(slow);
      request.abort();
    };
  }, [source, tries]);
  useEffect(
    () => () => {
      stop.current?.();
      setWaiting(false); // nothing should start to speak when someone comes back to the page
    },
    [source],
  );

  const tap = () => {
    if (playing) return stop.current?.();
    if (voice && !failed) return start(voice, at);
    wake();
    setWaiting(true);
    if (failed) setTries(tries + 1);
  };

  const seconds = Math.max(1, Math.round(voice?.seconds ?? 0));
  const share = voice?.seconds ? at / voice.seconds : 0;
  return (
    <div className={className}>
      <button
        type="button"
        className="voice flex min-h-15 w-full cursor-pointer items-center gap-3 rounded-full py-2 pl-2 pr-5 text-left text-night"
        data-playing={playing}
        aria-label={failed ? `${label} did not load. Try again` : `${playing ? "Pause" : "Play"}: ${label}${voice ? `, ${seconds} second${seconds > 1 ? "s" : ""}` : ""}`}
        aria-busy={waiting}
        onClick={tap}
      >
        <span className="voice-knob relative flex size-11 shrink-0 items-center justify-center rounded-full text-gold">
          <Icon name={failed ? "undo" : playing ? "pause" : "play"} className="size-6" />
        </span>
        {failed ? (
          <span className="leading-snug">The voice message did not load. Tap to try again.</span>
        ) : (
          <>
            <span className="wave" data-waiting={!voice} aria-hidden="true">
              {Array.from({ length: BARS }, (_, i) => (
                <i key={i} style={{ height: `${bars ? 10 + 90 * bars[i] ** 0.7 : 0}%` }} data-on={share > (i + 0.5) / BARS} data-now={playing && Math.floor(share * BARS) === i} />
              ))}
            </span>
            <span className="min-w-9 text-right font-semibold tabular-nums" aria-hidden="true">
              {voice && clock(playing || at ? at : seconds)}
            </span>
          </>
        )}
      </button>
      <span className="sr-only" role="status">
        {failed && "The voice message did not load."}
      </span>
    </div>
  );
}
