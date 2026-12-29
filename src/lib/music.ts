import { arrange, midi, SCALE, songByKey, SONGS, type Song, type Voice } from "./songs";

/* ---------- Instruments: worked out once per note, then played like recordings ---------- */

const RATE = 32000;
type Wave = Float32Array<ArrayBuffer>;
const hertz = (note: number) => 440 * 2 ** ((note - 69) / 12);

/** Adds a sine wave that dies away and has gone after `fade` seconds. */
function ring(out: Wave, hz: number, loud: number, fade: number, from = 0) {
  if (hz > RATE * 0.42) return;
  const turn = (2 * Math.PI * hz) / RATE;
  const keep = Math.exp(-6.9 / (fade * RATE));
  const a = 2 * keep * Math.cos(turn);
  const b = keep * keep;
  let y1 = (-loud * Math.sin(turn)) / keep;
  let y2 = (-loud * Math.sin(2 * turn)) / b;
  const start = Math.floor(from * RATE);
  const end = Math.min(out.length, start + Math.ceil(fade * RATE * 1.1));
  for (let i = start; i < end; i++) {
    const y = a * y1 - b * y2;
    out[i] += y;
    y2 = y1;
    y1 = y;
  }
}
/** Adds a burst of noise between two pitches. */
function puff(out: Wave, low: number, high: number, loud: number, fade: number, from = 0) {
  const lo = 1 - Math.exp((-2 * Math.PI * low) / RATE);
  const hi = 1 - Math.exp((-2 * Math.PI * high) / RATE);
  const keep = Math.exp(-6.9 / (fade * RATE));
  const start = Math.floor(from * RATE);
  const end = Math.min(out.length, start + Math.ceil(fade * RATE * 1.1));
  let soft = 0;
  let deep = 0;
  for (let i = start, level = loud; i < end; i++, level *= keep) {
    soft += hi * (Math.random() * 2 - 1 - soft);
    deep += lo * (soft - deep);
    out[i] += level * (soft - deep);
  }
}
/** Adds a tone whose pitch slides, as on the skin of a drum. */
function skin(out: Wave, hz: number, to: number, bend: number, loud: number, fade: number, from = 0) {
  let phase = 0;
  for (let i = Math.floor(from * RATE), t = 0; i < out.length && t < fade * 1.1; i++, t += 1 / RATE) {
    phase += (2 * Math.PI * (to + (hz - to) * Math.exp(-t / bend))) / RATE;
    out[i] += loud * Math.sin(phase) * Math.exp((-6.9 * t) / fade);
  }
}

/** Seconds, and how to make the sound at one pitch. Higher notes ring for less time. */
type Recipe = { long: number; loop?: boolean; make: (out: Wave, hz: number) => void };
const RECIPES: Record<string, Recipe> = {
  bell: {
    long: 2.8,
    make(out, hz) {
      const fade = 2.6 * (520 / hz) ** 0.3;
      for (const [ratio, loud, part] of [[0.5, 0.16, 1], [1, 1, 1], [1.0016, 0.3, 0.8], [2, 0.3, 0.6], [3.01, 0.18, 0.4], [4.1, 0.1, 0.25], [5.4, 0.05, 0.15]]) ring(out, hz * ratio, loud, fade * part);
      puff(out, 800, 3000, 0.2, 0.02);
    },
  },
  box: {
    long: 2.2,
    make(out, hz) {
      const fade = 2 * (520 / hz) ** 0.3;
      for (const [ratio, loud, part] of [[1, 1, 1], [1.002, 0.25, 0.8], [2.005, 0.2, 0.6], [4.02, 0.12, 0.25], [6.27, 0.08, 0.12]]) ring(out, hz * ratio, loud, fade * part);
      puff(out, 1500, 4500, 0.16, 0.012);
    },
  },
  marimba: {
    long: 1.1,
    make(out, hz) {
      const fade = 1 * (520 / hz) ** 0.5;
      for (const [ratio, loud, part] of [[1, 1, 1], [2, 0.06, 0.5], [3.94, 0.24, 0.22], [9.3, 0.06, 0.06]]) ring(out, hz * ratio, loud, fade * part);
      puff(out, 200, 1200, 0.5, 0.03);
    },
  },
  harp: {
    long: 1.9,
    make(out, hz) {
      const fade = 1.8 * (400 / hz) ** 0.35;
      for (let k = 1; k <= 9; k++) ring(out, hz * k * Math.sqrt(1 + 0.0002 * k * k), Math.abs(Math.sin(Math.PI * k * 0.37)) / k ** 1.5, fade / (1 + 0.55 * (k - 1)));
      puff(out, 150, 900, 0.3, 0.03);
    },
  },
  santoor: {
    long: 2.4,
    make(out, hz) {
      const fade = 2.3 * (520 / hz) ** 0.3;
      // Every note is several strings, never perfectly in tune with each other.
      for (let k = 1; k <= 10; k++) {
        const loud = Math.abs(Math.sin(Math.PI * k * 0.21)) / k ** 1.05 / (1 + (hz * k) / 5000);
        const tone = hz * k * Math.sqrt(1 + 0.00025 * k * k);
        ring(out, tone * 0.9994, loud, fade / (1 + 0.32 * (k - 1)));
        ring(out, tone * 1.0009, loud * 0.7, (fade * 0.8) / (1 + 0.32 * (k - 1)));
      }
      puff(out, 900, 3500, 0.3, 0.018);
      puff(out, 150, 700, 0.3, 0.04);
    },
  },
  bass: {
    long: 1.5,
    make(out, hz) {
      [1, 0.8, 0.5, 0.3, 0.16, 0.08].forEach((loud, i) => ring(out, hz * (i + 1), loud, 1.4 / (1 + 0.5 * i)));
      puff(out, 80, 500, 0.5, 0.03);
    },
  },
  // Three players a little apart. Every pitch fits the loop exactly, so it has no seam.
  strings: {
    long: 2,
    loop: true,
    make(out, hz) {
      for (let k = 1; k <= 7; k++)
        for (const off of [-1, 0, 1.5]) {
          const tone = (Math.round(hz * 2) / 2 + off) * k;
          const turn = (2 * Math.PI * tone) / RATE;
          const phase = k * 1.7 + off * 2.3;
          const loud = 1 / k ** 1.6 / (1 + ((hz * k) / 1500) ** 2);
          for (let i = 0; i < out.length; i++) out[i] += loud * Math.sin(phase + turn * i);
        }
    },
  },
  reed: {
    long: 1,
    loop: true,
    make(out, hz) {
      for (let k = 1; k <= 9; k++)
        for (const off of [0, 1]) {
          const turn = (2 * Math.PI * (Math.round(hz) + off) * k) / RATE;
          const loud = 1 / k ** 0.9 / (1 + ((hz * k) / 1700) ** 2);
          for (let i = 0; i < out.length; i++) out[i] += loud * Math.sin(k * k * 1.3 + off + turn * i);
        }
    },
  },
  // Four strings, one after the other, each blooming from high overtones to low ones.
  tanpura: {
    long: 5,
    loop: true,
    make(out, hz) {
      const twice = new Float32Array(out.length * 2);
      [0.75, 1, 1, 0.5].forEach((ratio, s) => {
        for (let k = 1; k <= 14; k++) {
          const tone = hz * ratio * k;
          const loud = (0.5 + 0.5 * Math.sin(k * 2.1) ** 2) / k ** 0.5 / (1 + (tone / 1500) ** 2);
          const from = (s * out.length) / 4 / RATE;
          const fade = 5.5 / (1 + 0.18 * k);
          ring(twice, tone, loud, fade, from);
          ring(twice, tone, -loud, 0.25 + 2 / k, from);
        }
      });
      for (let i = 0; i < out.length; i++) out[i] = twice[i] + twice[i + out.length];
    },
  },
  // Drums, by the letters used in songs.ts.
  k: { long: 0.4, make: (out) => { skin(out, 190, 58, 0.03, 1, 0.34); skin(out, 380, 120, 0.02, 0.35, 0.12); puff(out, 200, 1500, 0.3, 0.012); } },
  c: { long: 0.3, make: (out) => [0, 0.011, 0.024].forEach((t, i) => puff(out, 700, 2200, 1, i === 2 ? 0.2 : 0.03, t)) },
  s: { long: 0.12, make: (out) => { puff(out, 4500, 9000, 0.5, 0.05); puff(out, 4500, 9000, 1, 0.09, 0.015); } },
  m: { long: 1.2, make: (out) => { for (const [ratio, loud, fade] of [[1, 1, 1.1], [1.007, 0.8, 1], [2.51, 0.35, 0.5], [3.9, 0.12, 0.25]]) ring(out, 2300 * ratio, loud, fade); } },
  t: { long: 0.12, make: (out) => { for (const [hz, loud, fade] of [[1150, 0.6, 0.05], [1900, 1, 0.07], [3050, 0.4, 0.04]]) ring(out, hz, loud, fade); puff(out, 800, 3000, 0.5, 0.01); } },
  x: { long: 0.25, make: (out) => { skin(out, 260, 180, 0.02, 0.6, 0.12); ring(out, 330, 0.3, 0.09); puff(out, 1100, 5000, 1.4, 0.2); } },
  // Tabla: d is both hands, g the left one, n and r the right one.
  d: { long: 0.6, make: (out) => { RECIPES.g.make(out, 0); RECIPES.n.make(out, 0); } },
  g: { long: 0.6, make: (out) => { skin(out, 78, 112, 0.09, 1, 0.5); skin(out, 156, 224, 0.09, 0.5, 0.36); skin(out, 234, 336, 0.09, 0.2, 0.2); puff(out, 100, 600, 0.7, 0.03); } },
  n: { long: 0.5, make: (out) => { for (const [ratio, loud, fade] of [[1, 0.3, 0.2], [2, 0.8, 0.42], [3, 0.5, 0.32], [4, 0.2, 0.2], [5, 0.12, 0.14]]) ring(out, 262 * ratio, loud, fade); puff(out, 900, 3500, 0.6, 0.012); } },
  r: { long: 0.1, make: (out) => { puff(out, 500, 2200, 1, 0.035); ring(out, 420, 0.25, 0.05); } },
};

const samples = new Map<string, AudioBuffer>();
/** The recording of a sound near `note`, and how fast to play it to be in tune. Neighbours share one. */
function sample(by: string, note: number) {
  const root = by.length === 1 || by === "tanpura" ? 60 : Math.round(note / 3) * 3;
  const id = by + root;
  let buffer = samples.get(id);
  if (!buffer) {
    const { long, loop, make } = RECIPES[by];
    const out = new Float32Array(Math.round(long * RATE));
    make(out, hertz(root));
    let peak = 0;
    for (const v of out) peak = Math.max(peak, Math.abs(v));
    const soft = loop ? 0 : RATE * 0.0015;
    for (let i = 0; i < out.length; i++) out[i] *= (1 / peak) * (loop ? 1 : Math.min(1, (i + 1) / soft, (out.length - i) / (RATE * 0.04)));
    buffer = new AudioBuffer({ length: out.length, sampleRate: RATE });
    buffer.copyToChannel(out, 0);
    if (samples.size > 90) samples.clear();
    samples.set(id, buffer);
  }
  return { buffer, rate: 2 ** ((note - root) / 12) };
}

/* ---------- The room ---------- */

type Rig = { ctx: BaseAudioContext; music: GainNode; effects: GainNode; end: GainNode; air: AudioBuffer; reed: PeriodicWave };

/** A small hall: a few early reflections, and a tail that grows darker as it fades. */
function hall(ctx: BaseAudioContext) {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(2, Math.round(rate * 1.5), rate);
  for (const side of [0, 1]) {
    const d = buffer.getChannelData(side);
    let soft = 0;
    for (let i = Math.round(rate * 0.016); i < d.length; i++) {
      const left = 1 - i / d.length;
      soft += (0.04 + 0.4 * left * left) * (Math.random() * 2 - 1 - soft);
      d[i] = soft * left ** 3;
    }
    for (const [ms, loud] of [[11, 0.5], [17, 0.42], [27, 0.3], [39, 0.2]]) d[Math.round((rate * (ms + side * 2.7)) / 1000)] += loud;
  }
  return buffer;
}
/** Music and effects, with a soft echo and a limiter between them and the speaker. */
function build(ctx: BaseAudioContext): Rig {
  const music = ctx.createGain();
  const effects = ctx.createGain();
  const end = ctx.createGain();
  const limit = new DynamicsCompressorNode(ctx, { threshold: -10, knee: 8, ratio: 10, attack: 0.003, release: 0.18 });
  const thin = new BiquadFilterNode(ctx, { type: "highpass", frequency: 340 });
  const room = new ConvolverNode(ctx, { buffer: hall(ctx) });
  const wet = new GainNode(ctx, { gain: 0.32 });
  for (const from of [music, effects]) {
    from.connect(limit);
    from.connect(thin);
  }
  thin.connect(room).connect(wet).connect(limit);
  limit.connect(end).connect(ctx.destination);
  const air = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = air.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const reed = ctx.createPeriodicWave(new Float32Array(7), new Float32Array([0, 1, 0.26, 0.13, 0.05, 0.025, 0.012]));
  return { ctx, music, effects, end, air, reed };
}

/** Plays one recorded sound and returns its source. */
function hit({ ctx }: Rig, out: AudioNode, by: string, note: number, at: number, loud: number, long = 0) {
  const { buffer, rate } = sample(by, note);
  const source = new AudioBufferSourceNode(ctx, { buffer, playbackRate: rate, loop: !!RECIPES[by].loop });
  const gain = new GainNode(ctx, { gain: long ? 0 : loud });
  source.connect(gain).connect(out);
  if (long) {
    // Held sounds swell in and fade out, and overlap with the next one.
    const rise = Math.min(0.35, long / 3);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(loud, at + rise);
    gain.gain.setTargetAtTime(0, at + long - 0.05, 0.16);
    source.start(at);
    source.stop(at + long + 1);
  } else source.start(at);
  return source;
}

/** A bamboo flute: one breath for a run of notes, sliding from each to the next. */
function blow({ ctx, air, reed }: Rig, out: AudioNode, notes: { hz: number; at: number; long: number; loud: number }[]) {
  const first = notes[0];
  const last = notes[notes.length - 1];
  const stop = last.at + last.long + 0.4;
  const tone = new OscillatorNode(ctx, { type: "custom", periodicWave: reed, frequency: first.hz * 0.97 });
  const body = new GainNode(ctx, { gain: 0 });
  const wobble = new OscillatorNode(ctx, { frequency: 5.1 });
  const depth = new GainNode(ctx, { gain: 0 });
  const breath = new AudioBufferSourceNode(ctx, { buffer: air, loop: true });
  const mouth = new BiquadFilterNode(ctx, { type: "bandpass", frequency: first.hz * 2, Q: 1.2 });
  const hiss = new GainNode(ctx, { gain: 0 });
  wobble.connect(depth).connect(tone.detune);
  tone.connect(body).connect(out);
  breath.connect(mouth).connect(hiss).connect(out);
  notes.forEach(({ hz, at, long, loud }, i) => {
    const next = notes[i + 1];
    tone.frequency.setTargetAtTime(hz, Math.max(first.at, at - 0.02), i ? 0.018 : 0.03);
    mouth.frequency.setTargetAtTime(hz * 2, at, 0.02);
    body.gain.setTargetAtTime(loud, at, i ? 0.022 : 0.035);
    body.gain.setTargetAtTime(loud * 0.8, at + 0.12, 0.25);
    hiss.gain.setTargetAtTime(loud * 0.16, at, 0.012);
    hiss.gain.setTargetAtTime(loud * 0.05, at + 0.05, 0.05);
    // The tremble comes late, and only on notes that last.
    depth.gain.setTargetAtTime(0, at, 0.02);
    if (long > 0.55) depth.gain.setTargetAtTime(20, at + 0.3, 0.25);
    const end = at + long;
    body.gain.setTargetAtTime(next ? loud * (next.hz === hz ? 0.15 : 0.5) : 0, end - (next ? 0.045 : 0.07), next ? 0.014 : 0.06);
    if (!next) hiss.gain.setTargetAtTime(0, end - 0.07, 0.04);
  });
  for (const source of [tone, wobble, breath]) {
    source.start(first.at);
    source.stop(stop);
  }
  return [tone, wobble, breath];
}

/* ---------- Playing a song ---------- */

/** How loud each player is, and where they sit from left to right. */
const DESK: Record<string, [number, number]> = {
  bell: [0.3, 0], box: [0.32, 0], marimba: [0.42, 0], harp: [0.36, 0], santoor: [0.3, 0], flute: [0.26, 0],
  second: [0.26, 0.25], answer: [0.26, -0.35], arp: [0.3, 0.3], chord: [0.22, -0.2], reed: [0.07, -0.2], bass: [0.3, 0], strings: [0.075, 0], tanpura: [0.1, 0],
  k: [0.34, 0], c: [0.13, 0.15], s: [0.05, -0.3], m: [0.035, 0.35], t: [0.09, 0.3], x: [0.12, 0.1], d: [0.24, 0.1], g: [0.22, 0.1], n: [0.12, 0.1], r: [0.1, 0.1],
};

/** One performance. `bar` and `pass` move on as it plays, so it can stop and continue later. */
type Take = { song: Song; lead: Voice; key: number; speed: number; bar: number; pass: number };
const take = (song: Song, change?: Partial<Take>): Take => ({ song, lead: song.leads[0], key: 0, speed: 1, bar: song.pickup ? -1 : 0, pass: 0, ...change });

function perform(rig: Rig, now: Take, start: number, loud = 1) {
  const { ctx } = rig;
  const { song, lead, key } = now;
  const beat = 60 / (song.tempo * now.speed);
  const out = new GainNode(ctx, { gain: loud * (song.gain ?? 1) });
  out.connect(rig.music);
  const seats = new Map<string, AudioNode>();
  const seat = (name: string) => {
    let node = seats.get(name);
    if (!node) {
      node = new StereoPannerNode(ctx, { pan: DESK[name][1] });
      node.connect(out);
      seats.set(name, node);
    }
    return node;
  };
  const sounding = new Set<AudioScheduledSourceNode>();
  const keep = (source: AudioScheduledSourceNode) => {
    sounding.add(source);
    source.onended = () => sounding.delete(source);
  };
  let at = start;
  return {
    now,
    start,
    beat,
    /** Plans whole bars ahead until the time `until`. */
    fill(until: number) {
      if (at < ctx.currentTime) at = ctx.currentTime + 0.1; // the phone was busy or asleep
      while (at < until) {
        const breath: { hz: number; at: number; long: number; loud: number }[] = [];
        for (const n of arrange(song, lead, now.bar, now.pass)) {
          const loose = (Math.random() - 0.5) * 0.01;
          const time = Math.max(ctx.currentTime, at + n.at * beat + (n.by === "chord" ? Math.random() * 0.018 : loose));
          const note = n.midi + key;
          const level = DESK[n.by][0] * n.loud * (0.94 + Math.random() * 0.12);
          if (n.by === "flute") breath.push({ hz: hertz(note), at: time, long: n.long * beat, loud: level });
          else {
            const by = n.by === "second" ? (lead === "flute" ? "harp" : lead) : n.by === "answer" ? (lead === "santoor" ? "box" : "santoor") : n.by === "arp" || n.by === "chord" ? "harp" : n.by;
            keep(hit(rig, seat(n.by), by, note, time, level, RECIPES[by].loop ? n.long * beat : 0));
          }
        }
        if (breath.length) blow(rig, seat("flute"), breath).forEach(keep);
        at += (now.bar < 0 ? 1 : song.beats) * beat;
        now.bar = (now.bar + 1) % song.bars.length;
        if (now.bar === 0 && at > start + 2 * beat) now.pass++;
      }
    },
    /** Fades out and leaves nothing behind. */
    stop(seconds: number) {
      const t = ctx.currentTime;
      out.gain.setTargetAtTime(0, t, seconds / 4);
      for (const source of sounding) source.stop(t + seconds * 1.5);
    },
  };
}

/** Deals every song once, in random order, before any comes round again. */
export function dealSong(played: number[], total: number, random = Math.random) {
  const all = Array.from({ length: total }, (_, i) => i);
  const fresh = all.filter((i) => !played.includes(i));
  const pool = fresh.length ? fresh : all.filter((i) => i !== played.at(-1));
  const next = pool[Math.floor(random() * pool.length)];
  return { next, played: fresh.length ? [...played, next] : [next] };
}

export type MusicState = { title: string; playing: boolean; muted: boolean };
const SILENT: MusicState = { title: "", playing: false, muted: false };
export const music = {
  subscribe: (l: () => void) => () => void l,
  get: () => SILENT,
  getServer: () => SILENT,
  async start() {},
  toggle() {},
  play(key: string, options?: { preview?: boolean }) { void key; void options; },
  hidden(hide: boolean) { void hide; },
  hush() {},
  duck(on: boolean) { void on; },
  toll(left: number) { void left; },
  beat() {},
  thump() {},
  seal() {},
  rise() {},
  chime() {},
  boom() {},
};
export async function renderSong(key: string, seconds: number): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, Math.ceil(44100 * seconds), 44100);
  const song = songByKey(key);
  if (song) perform(build(ctx), take(song), 0.06).fill(seconds);
  return ctx.startRendering();
}
void [midi, SCALE, SONGS];
