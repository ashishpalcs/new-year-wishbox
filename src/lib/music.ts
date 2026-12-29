import { chord, parseNotes, SONGS, type Song } from "./songs";

type Voice = "bell" | "marimba" | "pluck" | "flute";
export type Mix = { voice: Voice; key: number; speed: number };

// Partials: frequency ratio, loudness, seconds to fade.
const VOICES: Record<Voice, { wave: OscillatorType; attack: number; partials: [number, number, number][] }> = {
  bell: { wave: "sine", attack: 0.004, partials: [[1, 0.5, 2.2], [2.76, 0.16, 1.1], [5.4, 0.06, 0.5]] },
  marimba: { wave: "sine", attack: 0.004, partials: [[1, 0.7, 0.9], [3.9, 0.14, 0.18]] },
  pluck: { wave: "triangle", attack: 0.005, partials: [[1, 0.5, 1.1], [2, 0.2, 0.6], [3, 0.12, 0.35]] },
  flute: { wave: "triangle", attack: 0.06, partials: [[1, 0.42, 1.3], [2, 0.07, 0.8]] },
};
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

function tone(ctx: BaseAudioContext, out: AudioNode, wave: OscillatorType, hz: number, at: number, level: number, attack: number, fade: number) {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = wave;
  osc.frequency.value = hz;
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(level, at + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, at + attack + fade);
  osc.connect(env).connect(out);
  osc.start(at);
  osc.stop(at + attack + fade + 0.02);
}
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
function play(ctx: BaseAudioContext, out: AudioNode, voice: Voice, midi: number, at: number, level: number) {
  const v = VOICES[voice];
  for (const [ratio, loud, fade] of v.partials) tone(ctx, out, v.wave, hz(midi) * ratio, at, loud * level, v.attack, fade);
}
function noise(ctx: BaseAudioContext, out: AudioNode, at: number, type: BiquadFilterType, freq: number, level: number, fade: number) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * fade), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.value = level;
  source.connect(filter).connect(gain).connect(out);
  source.start(at);
}

/** Speakers, with a soft echo and a limiter in front of them. */
export function createOutput(ctx: BaseAudioContext) {
  const master = ctx.createGain();
  const limit = ctx.createDynamicsCompressor();
  const room = ctx.createConvolver();
  const wet = ctx.createGain();
  const impulse = ctx.createBuffer(2, ctx.sampleRate * 1.6, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = impulse.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 4;
  }
  room.buffer = impulse;
  wet.gain.value = 0.22;
  master.gain.value = 0.5;
  master.connect(limit);
  master.connect(room).connect(wet).connect(limit);
  limit.connect(ctx.destination);
  return master;
}

/** Schedules one full pass of a song and returns the time it ends. */
export function playSong(ctx: BaseAudioContext, out: AudioNode, song: Song, mix: Mix, start: number) {
  const beat = 60 / (song.tempo * mix.speed);
  let t = start;
  const melody = (text: string) => {
    let at = t;
    for (const n of parseNotes(text)) {
      play(ctx, out, mix.voice, n.midi + mix.key, at, 0.5);
      at += n.beats * beat;
    }
  };
  if (song.pickup) {
    melody(song.pickup);
    t += beat;
  }
  for (const bar of song.bars) {
    const space = bar.indexOf(" ");
    const notes = chord(bar.slice(0, space)).map((n) => n + mix.key);
    melody(bar.slice(space + 1));
    for (const n of notes) tone(ctx, out, "sine", hz(n), t, 0.07, 0.15, song.beats * beat);
    tone(ctx, out, "triangle", hz(notes[0] - 12), t, 0.2, 0.01, beat * 1.6);
    for (let b = 0; b < song.beats; b++) {
      if (b) play(ctx, out, "pluck", notes[b % 3] + 12, t + b * beat, 0.13);
      if (!song.drums) continue;
      if (b % 2 === 0) tone(ctx, out, "sine", 62, t + b * beat, 0.4, 0.004, 0.2);
      else noise(ctx, out, t + b * beat, "bandpass", 1900, 0.16, 0.13);
      noise(ctx, out, t + (b + 0.5) * beat, "highpass", 7000, 0.05, 0.05);
    }
    t += song.beats * beat;
  }
  // An early first note belongs to the last bar of the pass before.
  return song.pickup ? t - beat : t;
}

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage can be blocked
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {}
};

/** Deals every song once, in random order, before any comes round again. */
export function dealSong(played: number[], total: number, random = Math.random) {
  const fresh = Array.from({ length: total }, (_, i) => i).filter((i) => !played.includes(i));
  const pool = fresh.length ? fresh : Array.from({ length: total }, (_, i) => i).filter((i) => i !== played.at(-1));
  const next = pool[Math.floor(random() * pool.length)];
  return { next, played: fresh.length ? [...played, next] : [next] };
}
function nextSong() {
  const played = (read("wishbox_songs") ?? "").split(",").filter((s) => /^\d+$/.test(s)).map(Number);
  const deal = dealSong(played, SONGS.length);
  write("wishbox_songs", deal.played.join(","));
  return SONGS[deal.next];
}

export type MusicState = { title: string; playing: boolean; muted: boolean };
const SILENT: MusicState = { title: "", playing: false, muted: false };
let state = SILENT;
const listeners = new Set<() => void>();
const set = (change: Partial<MusicState>) => {
  state = { ...state, ...change };
  listeners.forEach((l) => l());
};
let ctx: AudioContext | null = null;
let out: GainNode | null = null; // everything
let channel: GainNode | null = null; // the current song
let timer: ReturnType<typeof setTimeout> | undefined;

let wanted: Song | undefined;
function begin() {
  if (!ctx || !out) return;
  const song = wanted ?? nextSong();
  wanted = undefined;
  clearTimeout(timer);
  channel?.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
  const lane = ctx.createGain();
  lane.connect(out);
  channel = lane;
  const mix: Mix = { voice: pick(["bell", "marimba", "pluck", "flute"] as const), key: pick([-3, -2, 0, 2, 3]), speed: 0.95 + Math.random() * 0.12 };
  let end = playSong(ctx, lane, song, mix, ctx.currentTime + 0.15);
  // Each pass is scheduled shortly before the last one ends.
  const again = () => {
    timer = setTimeout(() => {
      if (!ctx || channel !== lane) return;
      if (end - ctx.currentTime < 2) end = playSong(ctx, lane, song, mix, end);
      again();
    }, 800);
  };
  again();
  set({ title: song.title, playing: true });
}

export const music = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
  get: () => state,
  getServer: () => SILENT,
  /** Starts a new song if the browser allows sound yet and it is not turned off. */
  async start() {
    if (read("wishbox_muted")) return set({ muted: true });
    if (!ctx) {
      ctx = new AudioContext();
      out = createOutput(ctx);
      const c = ctx;
      c.addEventListener("statechange", () => c.state === "running" && !channel && !state.muted && begin());
    }
    if (!document.hidden) await ctx.resume().catch(() => {});
  },
  toggle() {
    const off = state.playing;
    write("wishbox_muted", off ? "1" : "");
    set({ playing: false, muted: off });
    if (off) return void ctx?.suspend();
    if (channel) set({ playing: true });
    void music.start();
  },
  /** Plays one song by its key, unless music is turned off. */
  play(key: string) {
    const song = SONGS.find((s) => s.key === key);
    if (!song || state.muted) return;
    wanted = song;
    if (state.playing) begin();
    else void music.start();
  },
  next() {
    if (state.playing) begin();
  },
  /** Silences the music while the page is in the background. */
  hidden(hide: boolean) {
    if (state.playing) void (hide ? ctx?.suspend() : ctx?.resume());
  },
  boom() {
    if (!ctx || !out || !state.playing || ctx.state !== "running") return;
    noise(ctx, out, ctx.currentTime, "lowpass", 420, 0.9, 0.9);
    tone(ctx, out, "sine", 48, ctx.currentTime, 0.4, 0.005, 0.4);
    noise(ctx, out, ctx.currentTime + 0.25, "highpass", 5000, 0.05, 0.7);
  },
  chime() {
    if (!ctx || !out || !state.playing || ctx.state !== "running") return;
    for (const [i, n] of [72, 76, 79, 84, 88].entries()) play(ctx, out, "bell", n, ctx.currentTime + i * 0.09, 0.4);
  },
};
