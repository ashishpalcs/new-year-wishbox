import { arrange, midi, SCALE, songByKey, SONGS, type Note, type Song, type Voice } from "./songs";

/* ---------- Instruments: worked out once per note, then played like recordings ---------- */

const RATE = 32000;
type Wave = Float32Array<ArrayBuffer>;
const hertz = (note: number) => 440 * 2 ** ((note - 69) / 12);

/** Adds a sine wave that dies away and has gone after `fade` seconds. Without a fade it stays. */
function ring(out: Wave, hz: number, loud: number, fade = Infinity, from = 0, phase = 0) {
  if (hz > RATE * 0.42) return;
  const turn = (2 * Math.PI * hz) / RATE;
  const keep = Math.exp(-6.9 / (fade * RATE));
  const a = 2 * keep * Math.cos(turn);
  const b = keep * keep;
  let y1 = (loud * Math.sin(phase - turn)) / keep;
  let y2 = (loud * Math.sin(phase - 2 * turn)) / b;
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
/** Adds a tone whose pitch slides from `hz` to `to`, as on the skin of a drum. */
function skin(out: Wave, hz: number, to: number, bend: number, loud: number, fade: number, from = 0) {
  const keep = Math.exp(-6.9 / (fade * RATE));
  const settle = Math.exp(-1 / (bend * RATE));
  const start = Math.floor(from * RATE);
  const end = Math.min(out.length, start + Math.ceil(fade * RATE * 1.1));
  let phase = 0;
  for (let i = start, level = loud, off = hz - to; i < end; i++, level *= keep, off *= settle) {
    phase += (2 * Math.PI * (to + off)) / RATE;
    out[i] += level * Math.sin(phase);
  }
}
/** Rounds off the peaks, so that a thud is full on a small speaker. */
const press = (out: Wave, by: number) => out.forEach((v, i) => (out[i] = Math.tanh(v * by)));
/** A list of partials: how many times the pitch, how loud, how many seconds. */
const strike = (out: Wave, hz: number, parts: [number, number, number][], fade = 1) => parts.forEach(([ratio, loud, long]) => ring(out, hz * ratio, loud, long * fade));

/** `long` is in seconds. `loop` sounds go on for as long as needed. `fixed` ones have a single recording. */
type Recipe = { long: number; loop?: boolean; fixed?: boolean; make: (out: Wave, hz: number) => void };
const RECIPES: Record<string, Recipe> = {
  bell: {
    long: 2.8,
    make(out, hz) {
      strike(out, hz, [[0.5, 0.1, 2.4], [1, 1, 2.6], [1.0016, 0.3, 2.1], [2, 0.3, 1.6], [3.01, 0.18, 1], [4.1, 0.1, 0.65], [5.4, 0.05, 0.4]], (520 / hz) ** 0.3);
      puff(out, 800, 3000, 0.2, 0.02);
    },
  },
  box: {
    long: 2.2,
    make(out, hz) {
      strike(out, hz, [[1, 1, 2], [1.002, 0.25, 1.6], [2.005, 0.2, 1.2], [4.02, 0.12, 0.5], [6.27, 0.08, 0.24]], (520 / hz) ** 0.3);
      puff(out, 1500, 4500, 0.16, 0.012);
    },
  },
  marimba: {
    long: 1.1,
    make(out, hz) {
      strike(out, hz, [[1, 1, 1], [2, 0.06, 0.5], [3.94, 0.24, 0.22], [9.3, 0.06, 0.06]], (520 / hz) ** 0.5);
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
  // Every note of a santoor is several strings, never perfectly in tune with each other.
  santoor: {
    long: 2.4,
    make(out, hz) {
      const fade = 2.3 * (520 / hz) ** 0.3;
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
  // Its two sticks in quick turns, for notes that last.
  roll: {
    long: 2.4,
    loop: true,
    make(out, hz) {
      const one = new Float32Array(Math.round(RATE * 0.5));
      RECIPES.santoor.make(one, hz);
      const strokes = 28;
      for (let s = 0; s < strokes; s++) {
        const from = Math.round(((s + (Math.random() - 0.5) * 0.12) * out.length) / strokes);
        const loud = (s % 2 ? 0.75 : 1) * (0.85 + Math.random() * 0.3);
        for (let i = 0; i < one.length; i++) out[(from + i + out.length) % out.length] += one[i] * loud * (1 - i / one.length);
      }
    },
  },
  bass: {
    long: 1.5,
    make(out, hz) {
      // Strong overtones, because small speakers cannot play the deep note itself.
      [0.8, 1, 0.8, 0.55, 0.36, 0.22, 0.1].forEach((loud, i) => ring(out, hz * (i + 1), loud, 1.4 / (1 + 0.35 * i)));
      puff(out, 100, 700, 0.6, 0.03);
    },
  },
  // Three players a little apart. Every pitch fits the loop exactly, so there is no seam.
  strings: {
    long: 2,
    loop: true,
    make(out, hz) {
      for (let k = 1; k <= 7; k++) for (const off of [-1, 0, 1.5]) ring(out, (Math.round(hz * 2) / 2 + off) * k, 1 / k ** 1.6 / (1 + ((hz * k) / 1500) ** 2), Infinity, 0, k * 1.7 + off * 2.3);
    },
  },
  // Four strings, one after the other, each blooming from high overtones to low ones.
  tanpura: {
    long: 5,
    loop: true,
    fixed: true,
    make(out, hz) {
      const twice = new Float32Array(out.length * 2);
      [0.75, 1, 1, 0.5].forEach((ratio, s) => {
        for (let k = 1; k <= 14; k++) {
          const tone = hz * ratio * k;
          const loud = (0.5 + 0.5 * Math.sin(k * 2.1) ** 2) / k ** 0.5 / (1 + (tone / 1500) ** 2);
          ring(twice, tone, loud, 5.5 / (1 + 0.18 * k), (s * 5) / 4);
          ring(twice, tone, -loud, 0.25 + 2 / k, (s * 5) / 4);
        }
      });
      for (let i = 0; i < out.length; i++) out[i] = twice[i] + twice[i + out.length];
    },
  },

  // Drums, by the letters used in songs.ts: kick, clap, shaker, little cymbals, sticks, snare.
  k: {
    long: 0.4,
    fixed: true,
    make(out) {
      skin(out, 190, 58, 0.03, 1, 0.34);
      skin(out, 620, 240, 0.02, 0.6, 0.1);
      puff(out, 200, 1500, 0.4, 0.015);
    },
  },
  c: { long: 0.3, fixed: true, make: (out) => [0.03, 0.03, 0.2].forEach((fade, i) => puff(out, 700, 2200, 1, fade, i * 0.012)) },
  s: {
    long: 0.12,
    fixed: true,
    make(out) {
      puff(out, 4500, 9000, 0.5, 0.05);
      puff(out, 4500, 9000, 1, 0.09, 0.015);
    },
  },
  m: { long: 1.2, fixed: true, make: (out) => strike(out, 2300, [[1, 1, 1.1], [1.007, 0.8, 1], [2.51, 0.35, 0.5], [3.9, 0.12, 0.25]]) },
  t: {
    long: 0.12,
    fixed: true,
    make(out) {
      strike(out, 1900, [[0.6, 0.6, 0.05], [1, 1, 0.07], [1.6, 0.4, 0.04]]);
      puff(out, 800, 3000, 0.5, 0.01);
    },
  },
  x: {
    long: 0.25,
    fixed: true,
    make(out) {
      skin(out, 260, 180, 0.02, 0.6, 0.12);
      ring(out, 330, 0.3, 0.09);
      puff(out, 1100, 5000, 1.4, 0.2);
    },
  },
  // Tabla: g is the left hand, n and r the right one, d both together.
  g: {
    long: 0.6,
    fixed: true,
    make(out) {
      skin(out, 78, 112, 0.09, 1, 0.5);
      skin(out, 156, 224, 0.09, 0.5, 0.36);
      skin(out, 234, 336, 0.09, 0.2, 0.2);
      puff(out, 100, 600, 0.7, 0.03);
    },
  },
  n: {
    long: 0.5,
    fixed: true,
    make(out) {
      strike(out, 262, [[1, 0.3, 0.2], [2, 0.8, 0.42], [3, 0.5, 0.32], [4, 0.2, 0.2], [5, 0.12, 0.14]]);
      puff(out, 900, 3500, 0.6, 0.012);
    },
  },
  r: {
    long: 0.1,
    fixed: true,
    make(out) {
      puff(out, 500, 2200, 1, 0.035);
      ring(out, 420, 0.25, 0.05);
    },
  },
  d: {
    long: 0.6,
    fixed: true,
    make(out, hz) {
      RECIPES.g.make(out, hz);
      RECIPES.n.make(out, hz);
    },
  },

  // A great bell. Its third is a major one, which keeps ten strokes in a row sweet.
  toll: {
    long: 5,
    make(out, hz) {
      strike(out, hz, [[0.5, 0.5, 5], [1, 0.8, 4.2], [1.003, 0.35, 3.6], [1.25, 0.35, 3], [1.5, 0.3, 2.6], [2, 1, 2.6], [2.007, 0.4, 2], [2.52, 0.28, 1.6], [3, 0.5, 1.6], [4.02, 0.42, 1.2], [5.4, 0.15, 0.6], [6.7, 0.08, 0.4]]);
      puff(out, 300, 2500, 0.5, 0.04);
    },
  },
  // Lower notes make bigger fireworks.
  boom: {
    long: 1.9,
    make(out, hz) {
      const size = hz / 262;
      skin(out, 130 * size, 44 * size, 0.06, 1, 0.6);
      puff(out, 60, 420 * size, 4, 1);
      puff(out, 500, 2200 * size, 9, 0.6);
      for (let i = 0; i < 60; i++) {
        const at = 0.25 + 1.3 * Math.random() ** 1.6;
        puff(out, 2500, 7000, 0.9 * (1.7 - at) * Math.random(), 0.006 + 0.008 * Math.random(), at);
      }
      press(out, 1.5);
    },
  },
  thump: {
    long: 0.4,
    make(out, hz) {
      const size = hz / 262;
      skin(out, 230 * size, 120 * size, 0.03, 1, 0.2);
      ring(out, 330 * size, 0.4, 0.12);
      ring(out, 640 * size, 0.8, 0.12);
      puff(out, 200, 1500, 1.6, 0.06);
      for (let i = 0; i < 4; i++) ring(out, (1500 + 1300 * Math.random()) * size, 0.1, 0.03, 0.05 + 0.18 * Math.random());
      press(out, 2);
    },
  },
  seal: {
    long: 0.7,
    fixed: true,
    make(out) {
      skin(out, 210, 120, 0.025, 1, 0.14);
      puff(out, 150, 900, 1.6, 0.07);
      puff(out, 1800, 5000, 0.5, 0.05, 0.004);
      puff(out, 1500, 4500, 0.35, 0.09, 0.15);
      puff(out, 1500, 4500, 0.2, 0.06, 0.25);
    },
  },
  beat: {
    long: 0.8,
    fixed: true,
    make(out) {
      for (const [at, loud] of [[0, 1], [0.27, 0.7]]) {
        skin(out, 120, 52, 0.04, loud, 0.24, at);
        skin(out, 240, 104, 0.04, loud * 0.5, 0.16, at);
        puff(out, 80, 300, loud, 0.08, at);
      }
    },
  },
  // Air that rises and thins out.
  sweep: {
    long: 2.4,
    fixed: true,
    make(out) {
      let soft = 0;
      let deep = 0;
      for (let i = 0; i < out.length; i++) {
        const t = i / out.length;
        const hi = 0.05 * 16 ** t;
        soft += hi * (Math.random() * 2 - 1 - soft);
        deep += hi * 0.35 * (soft - deep);
        out[i] = (soft - deep) * Math.sin(Math.PI * t ** 0.7) ** 2;
      }
    },
  },
};

const recordings = new Map<string, AudioBuffer>();
/** The recording of a sound near `note`, and how fast to play it to be in tune. Neighbours share one. */
function record(by: string, note: number) {
  const { long, loop, fixed, make } = RECIPES[by];
  const root = fixed ? 60 : Math.round(note / 3) * 3;
  const id = by + root;
  let buffer = recordings.get(id);
  if (!buffer) {
    const out = new Float32Array(Math.round(long * RATE));
    make(out, hertz(root));
    let peak = 1e-6;
    for (const v of out) if (v > peak || -v > peak) peak = Math.abs(v);
    const rise = RATE * 0.0015;
    const fall = RATE * 0.04;
    // Every sound starts and ends at zero, so nothing clicks.
    for (let i = 0; i < out.length; i++) out[i] *= loop ? 1 / peak : Math.min(1, i / rise, (out.length - 1 - i) / fall) / peak;
    buffer = new AudioBuffer({ length: out.length, sampleRate: RATE });
    buffer.copyToChannel(out, 0);
    if (recordings.size > 90) recordings.clear();
    recordings.set(id, buffer);
  }
  return { buffer, rate: 2 ** ((note - root) / 12) };
}

/* ---------- The room ---------- */

type Rig = { ctx: BaseAudioContext; music: GainNode; effects: GainNode; end: GainNode; air: AudioBuffer; reed: PeriodicWave };

/** The echo of a small hall: a few early reflections, and a tail that grows darker as it fades. */
function hall(ctx: BaseAudioContext) {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, rate, rate);
  const d = buffer.getChannelData(0);
  let soft = 0;
  for (let i = Math.round(rate * 0.016); i < d.length; i++) {
    const left = 1 - i / d.length;
    soft += (0.05 + 0.4 * left * left) * (Math.random() * 2 - 1 - soft);
    d[i] = soft * left * left * left;
  }
  for (const [ms, loud] of [[11, 0.5], [17, 0.42], [27, 0.3], [39, 0.2]]) d[Math.round((rate * ms) / 1000)] += loud;
  return buffer;
}
/** Music and effects, with the echo and a limiter between them and the speaker. */
function build<T extends BaseAudioContext>(ctx: T): Rig & { ctx: T } {
  const music = new GainNode(ctx);
  const effects = new GainNode(ctx);
  const end = new GainNode(ctx);
  const limit = new DynamicsCompressorNode(ctx, { threshold: -10, knee: 8, ratio: 10, attack: 0.003, release: 0.18 });
  const thin = new BiquadFilterNode(ctx, { type: "highpass", frequency: 340 });
  // One channel is half the work for a cheap phone. A small delay on one side makes it wide again.
  const room = new ConvolverNode(ctx, { buffer: hall(ctx), channelCount: 1, channelCountMode: "explicit" });
  const wet = new GainNode(ctx, { gain: 0.32 });
  const late = new DelayNode(ctx, { delayTime: 0.013 });
  const both = new ChannelMergerNode(ctx, { numberOfInputs: 2 });
  for (const from of [music, effects]) {
    from.connect(limit);
    from.connect(thin);
  }
  thin.connect(room).connect(wet).connect(both, 0, 0);
  wet.connect(late).connect(both, 0, 1);
  both.connect(limit);
  limit.connect(end).connect(ctx.destination);
  const air = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = air.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const reed = ctx.createPeriodicWave(new Float32Array(7), new Float32Array([0, 1, 0.26, 0.13, 0.05, 0.025, 0.012]));
  return { ctx, music, effects, end, air, reed };
}

/** Plays one recording and returns its source. When `long` is over, a struck note is damped and a held one fades. */
function hit({ ctx }: Rig, out: AudioNode, by: string, note: number, at: number, loud: number, long = 0) {
  const { buffer, rate } = record(by, note);
  const held = !!RECIPES[by].loop;
  const source = new AudioBufferSourceNode(ctx, { buffer, playbackRate: rate, loop: held });
  const gain = new GainNode(ctx, { gain: held ? 0 : loud });
  source.connect(gain).connect(out);
  source.start(at);
  if (held) {
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(loud, at + Math.min(0.35, long / 3));
  }
  if (long) {
    gain.gain.setTargetAtTime(0, at + long, 0.16);
    source.stop(at + long + 1);
  }
  return source;
}

type Breath = { hz: number; at: number; long: number; loud: number }[];
/** A bamboo flute: one breath for a run of notes, sliding from each to the next. */
function blow({ ctx, air, reed }: Rig, out: AudioNode, notes: Breath) {
  const first = notes[0];
  const last = notes[notes.length - 1];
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
    const end = at + long;
    tone.frequency.setTargetAtTime(hz, Math.max(first.at, at - 0.02), i ? 0.018 : 0.03);
    mouth.frequency.setTargetAtTime(hz * 2, at, 0.02);
    body.gain.setTargetAtTime(loud, at, i ? 0.022 : 0.035);
    // A quick note is over before it could settle.
    if (long > 0.22) body.gain.setTargetAtTime(loud * 0.8, at + 0.12, 0.25);
    hiss.gain.setTargetAtTime(loud * 0.16, at, 0.012);
    hiss.gain.setTargetAtTime(loud * 0.05, at + 0.05, 0.05);
    // The tremble comes late, and only on notes that last.
    depth.gain.setTargetAtTime(0, at, 0.02);
    if (long > 0.55) depth.gain.setTargetAtTime(20, at + 0.3, 0.25);
    if (next) body.gain.setTargetAtTime(loud * (next.hz === hz ? 0.15 : 0.5), end - 0.045, 0.014);
    else {
      body.gain.setTargetAtTime(0, end - 0.07, 0.06);
      hiss.gain.setTargetAtTime(0, end - 0.07, 0.04);
    }
  });
  const sources = [tone, wobble, breath];
  for (const source of sources) {
    source.start(first.at);
    source.stop(last.at + last.long + 0.4);
  }
  return sources;
}

/* ---------- Playing a song ---------- */

/** How loud each player is, and where they sit from left to right. */
const DESK: Record<string, [number, number]> = {
  bell: [0.33, 0], box: [0.33, 0], marimba: [0.47, 0], harp: [0.32, 0], santoor: [0.44, 0], flute: [0.145, 0],
  second: [0.24, 0.25], answer: [0.24, -0.35], roll: [0.11, -0.1], arp: [0.27, 0.3], chord: [0.22, -0.2], bass: [0.27, 0], strings: [0.07, 0], tanpura: [0.12, 0],
  k: [0.3, 0], c: [0.2, 0.15], s: [0.09, -0.3], m: [0.05, 0.35], t: [0.14, 0.3], x: [0.19, 0.1], d: [0.28, 0.1], g: [0.24, 0.1], n: [0.18, 0.1], r: [0.16, 0.1],
};
/** Which instrument takes a part. */
const cast = (part: string, lead: Voice) => {
  if (part === "second") return lead === "flute" ? "harp" : lead;
  if (part === "answer") return lead === "santoor" ? "box" : "santoor";
  return part === "arp" || part === "chord" ? "harp" : part;
};

/** One performance. `bar` and `pass` move on as it plays, so it can pause and continue later. */
type Take = { song: Song; lead: Voice; key: number; speed: number; bar: number; pass: number };
const take = (song: Song, change?: Partial<Take>): Take => ({ song, lead: song.leads[0], key: 0, speed: 1, bar: song.pickup ? -1 : 0, pass: 0, ...change });

function perform(rig: Rig, now: Take, start: number, loud = 1, rise = 0) {
  const { ctx } = rig;
  const { song, lead, key } = now;
  const beat = 60 / (song.tempo * now.speed);
  const level = loud * (song.gain ?? 1);
  const out = new GainNode(ctx, { gain: rise ? 0 : level });
  if (rise) out.gain.setTargetAtTime(level, start, rise / 3);
  out.connect(rig.music);
  const seats = new Map<string, AudioNode>();
  const seat = (part: string) => {
    let node = seats.get(part);
    if (!node) {
      node = new StereoPannerNode(ctx, { pan: DESK[part][1] });
      node.connect(out);
      seats.set(part, node);
    }
    return node;
  };
  const sounding = new Set<AudioScheduledSourceNode>();
  const keep = (source: AudioScheduledSourceNode) => {
    sounding.add(source);
    source.onended = () => sounding.delete(source);
  };
  let next = start; // when the next bar begins
  let queue: (Note & { time: number })[] = [];
  const turnPage = () => {
    const breath: Breath = [];
    for (const n of arrange(song, lead, now.bar, now.pass)) {
      // Nobody plays like a clock.
      const time = next + n.at * beat + (n.by === "chord" ? Math.random() * 0.018 : (Math.random() - 0.5) * 0.01);
      const loud = DESK[n.by][0] * n.loud * (0.94 + Math.random() * 0.12);
      if (n.by === "flute") breath.push({ hz: hertz(n.midi + key), at: Math.max(ctx.currentTime, time), long: n.long * beat, loud });
      else queue.push({ ...n, time, loud });
    }
    if (breath.length) blow(rig, seat("flute"), breath).forEach(keep);
    queue.sort((a, b) => a.time - b.time);
    next += (now.bar < 0 ? 1 : song.beats) * beat;
    now.bar = (now.bar + 1) % song.bars.length;
    if (now.bar === 0 && next > start + 2 * beat) now.pass++;
  };
  return {
    now,
    start,
    beat,
    /** Starts everything that is due before `until`, a few notes at a time. */
    fill(until: number) {
      if (next < ctx.currentTime) {
        // The phone was busy or asleep. Go on with the next bar instead of catching up.
        queue = [];
        next = ctx.currentTime + 0.1;
      }
      while (next < until) turnPage();
      const due = queue.findIndex((n) => n.time > until);
      for (const n of queue.splice(0, due < 0 ? queue.length : due)) keep(hit(rig, seat(n.by), cast(n.by, lead), n.midi + key, Math.max(ctx.currentTime, n.time), n.loud, n.long * beat));
    },
    /** Fades out and leaves nothing behind. */
    stop(seconds: number) {
      const t = ctx.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setTargetAtTime(0, t, seconds / 4);
      for (const source of sounding) source.stop(t + seconds * 1.5);
      setTimeout(() => out.disconnect(), seconds * 1500 + 300);
    },
  };
}

/** The start of a song as a sound file in memory, for videos. "none" is silence. */
export async function renderSong(key: string, seconds: number): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, Math.ceil(44100 * seconds), 44100);
  const song = songByKey(key);
  if (song) {
    const rig = build(ctx);
    const show = perform(rig, take(song), 0.06);
    // Planning a little at a time halves the work, where the browser can pause a recording.
    if (ctx.suspend) {
      show.fill(2);
      for (let t = 1; t < seconds; t++)
        void ctx.suspend(t).then(() => {
          show.fill(t + 2);
          return ctx.resume();
        });
    } else show.fill(seconds);
    rig.end.gain.setValueAtTime(1, Math.max(0, seconds - 1.2));
    rig.end.gain.linearRampToValueAtTime(0, seconds - 0.02);
  }
  return ctx.startRendering();
}

/* ---------- What the page hears ---------- */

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
  const all = Array.from({ length: total }, (_, i) => i);
  const fresh = all.filter((i) => !played.includes(i));
  const pool = fresh.length ? fresh : all.filter((i) => i !== played.at(-1));
  const next = pool[Math.floor(random() * pool.length)];
  return { next, played: fresh.length ? [...played, next] : [next] };
}
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
/** Another song on every visit, with another instrument, key and speed. */
function deal() {
  const played = (read("wishbox_songs") ?? "").split(",").filter((s) => /^\d+$/.test(s)).map(Number);
  const dealt = dealSong(played, SONGS.length);
  write("wishbox_songs", dealt.played.join(","));
  const song = SONGS[dealt.next];
  return take(song, { lead: pick(song.leads), key: pick([-3, -2, 0, 2, 3]), speed: 0.96 + Math.random() * 0.09 });
}

export type MusicState = { title: string; playing: boolean; muted: boolean };
const SILENT: MusicState = { title: "", playing: false, muted: false };
let state = SILENT;
const listeners = new Set<() => void>();
function set(change: Partial<MusicState>) {
  const next = { ...state, ...change };
  if (next.title === state.title && next.playing === state.playing && next.muted === state.muted) return;
  state = next;
  listeners.forEach((l) => l());
}

let rig: (Rig & { ctx: AudioContext }) | null = null;
/** The song of the page. Null is silence. */
let page: Take | null = null;
/** Silence was asked for, so the page may not choose a song of its own. */
let hushed = false;
/** What is heard for a moment instead: a song being tried, or nothing while a tune is being made. */
let guest: { take: Take | null; end: number } | null = null;
let stage: ReturnType<typeof perform> | null = null;
let timer: ReturnType<typeof setInterval> | undefined;
let low = false;
let resting = false;
/** Shows when the clock of the speakers last moved, and how often they had to be replaced. */
let pulse = { time: 0, seen: 0 };
let replaced = 0;
/** How loud the music is under a voice or the countdown. */
const WHISPER = 0.07;
/** No sound while the page is in the background or the microphone is on. */
const away = () => resting || document.hidden;

/** Makes what is heard match what is wanted, and plans the next notes. Runs a few times a second while a song plays. */
function update() {
  const live = rig?.ctx.state === "running" && !state.muted && !away();
  if (rig && live) {
    const time = rig.ctx.currentTime;
    if (time !== pulse.time) pulse = { time, seen: performance.now() };
    else if (performance.now() - pulse.seen > 2000 && replaced < 3) return reopen();
    if (guest && time >= guest.end) guest = null;
    const wanted = guest ? guest.take : page;
    if ((stage?.now ?? null) !== wanted) {
      const back = wanted === page && !!wanted && (wanted.bar > 0 || wanted.pass > 0);
      stage?.stop(wanted ? 0.6 : guest ? 0.4 : 1.4);
      stage = wanted && perform(rig, wanted, time + 0.12, guest ? 0.75 : 1, back ? 1.5 : 0);
    }
    stage?.fill(time + 1.6);
  }
  set({ playing: live && !!(stage || guest), title: (stage?.now ?? page)?.song.title ?? "" });
  if (live && (stage || guest)) timer ??= setInterval(update, 250);
  else {
    clearInterval(timer);
    timer = undefined;
  }
}
/** iPhones can come back from a call with speakers that say they run but stand still. Only new ones help. */
function reopen() {
  replaced++;
  rig?.ctx.close().catch(() => {});
  rig = stage = guest = null;
  update();
  wake();
}
/** Opens the speakers if the browser allows it. Until it does, every tap tries again. */
function wake() {
  if (state.muted || away()) return;
  try {
    if (!rig) {
      rig = build(new AudioContext());
      rig.music.gain.value = low ? WHISPER : 1;
      rig.ctx.onstatechange = update;
      pulse = { time: -1, seen: 0 };
    }
    rig.end.gain.cancelScheduledValues(0);
    rig.end.gain.setTargetAtTime(1, rig.ctx.currentTime, 0.05);
    // iPhones have a fourth state, "interrupted", after a call.
    if (rig.ctx.state !== "running") rig.ctx.resume().catch(() => {});
  } catch {} // no sound on this phone
  update();
}
/** Fades the speakers and then switches them off. */
function rest() {
  const now = rig;
  if (now) {
    now.end.gain.setTargetAtTime(0, now.ctx.currentTime, 0.04);
    setTimeout(() => (state.muted || away()) && now.ctx.suspend().catch(() => {}), 200);
  }
  update();
}

/** Plays a short sound, with or without a song. The tap that wakes the speakers still gets its sound, a moment later. */
function effect(play: (rig: Rig, at: number, key: number) => void) {
  if (state.muted || away()) return;
  const asked = performance.now();
  const go = () => {
    // Effects are in the key of the song.
    if (rig?.ctx.state === "running" && performance.now() - asked < 500) play(rig, rig.ctx.currentTime + 0.01, stage?.now.key ?? 0);
  };
  if (rig?.ctx.state === "running") return go();
  wake();
  rig?.ctx.addEventListener("statechange", go, { once: true });
}
let lastBoom = 0;

export const music = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
  get: () => state,
  getServer: () => SILENT,
  /** Begins the page's own song, unless there is one, silence was asked for, or the sound was turned off. */
  start() {
    if (read("wishbox_muted")) set({ muted: true });
    if (!hushed) page ??= deal();
    wake();
  },
  /** Every tap calls this, because browsers and phones only let a tap begin or bring back the sound. */
  wake() {
    if (rig?.ctx.state !== "running" && (page || guest)) wake();
  },
  toggle() {
    const off = state.playing;
    write("wishbox_muted", off ? "1" : "");
    set({ muted: off });
    if (off) return rest();
    hushed = false;
    page ??= deal();
    wake();
  },
  /** Plays a song by its key from now on. A preview is softer, and after about eight seconds the page's own song returns. "none" is silence. */
  play(key: string, options?: { preview?: boolean }) {
    if (key === "none") return options?.preview ? music.back() : music.hush();
    const song = songByKey(key);
    if (!song) return;
    if (!options?.preview) {
      // Asked twice for the same start, for example by a screen that is drawn twice.
      if (stage && stage.now === page && page.song.key === key && rig && rig.ctx.currentTime - stage.start < 1) return;
      guest = null;
      hushed = false;
      page = take(song);
      return wake();
    }
    if (state.muted) return;
    const bar = (song.beats * 60) / song.tempo;
    guest = { take: take(song), end: (rig?.ctx.currentTime ?? 0) + 0.12 + bar * (key.startsWith("own:") ? song.bars.length : Math.ceil(7.5 / bar)) };
    wake();
  },
  /** Ends a preview early. */
  back() {
    guest = null;
    update();
  },
  /** Fades to real silence. It lasts until `play`, a tap on the music button, or the next visit. */
  hush() {
    page = guest = null;
    hushed = true;
    update();
  },
  /** Lowers the music under something more important. */
  duck(on: boolean) {
    low = on;
    rig?.music.gain.setTargetAtTime(on ? WHISPER : 1, rig.ctx.currentTime, on ? 0.15 : 0.5);
  },
  /** Rests while the page is in the background or the microphone is on. */
  hidden(hide: boolean) {
    resting = hide;
    if (hide) rest();
    else if (page || guest || rig) wake();
  },

  /** One of the eight notes of a tune of your own. The page's song waits until the tune is made. */
  note(step: number) {
    if (state.muted) return;
    guest = { take: null, end: (rig?.ctx.currentTime ?? 0) + 5 };
    wake();
    effect((rig, at) => hit(rig, rig.effects, "box", midi(SCALE[step]), at, 0.34));
  },
  /** How many steps of a tune of your own have been heard, or -1 when none is playing. */
  step() {
    if (!stage || stage.now !== guest?.take || !stage.now.song.key.startsWith("own:") || !rig) return -1;
    return Math.floor(((rig.ctx.currentTime - stage.start) / stage.beat) * 2);
  },

  /** The bell of the last ten seconds. Above it a smaller one climbs towards the note that comes at midnight. */
  toll(left: number) {
    const near = Math.min(1, Math.max(0, (10 - left) / 9));
    effect((rig, at, key) => {
      hit(rig, rig.effects, "toll", 55 + key, at, 0.36 + 0.12 * near);
      const steps = [55, 60, 62, 64, 65, 67, 69, 71, 74, 79];
      const top = steps[Math.round(near * 9)] + 12 + key;
      hit(rig, rig.effects, "bell", top, at + 0.01, 0.05 + 0.1 * near);
      // The last three strokes are answered at the half second.
      if (left <= 3) hit(rig, rig.effects, "bell", top, at + 0.5, 0.09);
    });
  },
  /** A soft heartbeat. */
  beat: () => effect((rig, at) => hit(rig, rig.effects, "beat", 60, at, 0.55)),
  /** A gift that shakes or bumps. */
  thump: () => effect((rig, at) => hit(rig, rig.effects, "thump", 57 + Math.random() * 7, at, 0.5 + Math.random() * 0.15)),
  /** A wax seal pressed on paper. */
  seal: () => effect((rig, at) => hit(rig, rig.effects, "seal", 60, at, 0.5)),
  /** A shimmer that goes up with a lantern. */
  rise: () =>
    effect((rig, at, key) => {
      hit(rig, rig.effects, "sweep", 60, at, 0.09);
      [60, 64, 67, 72, 74, 76, 79, 84, 88].forEach((n, i) => hit(rig, rig.effects, i > 4 ? "box" : "harp", n + key, at + 0.1 + i * 0.13 - i * i * 0.004, 0.07 + 0.007 * i));
    }),
  /** A little run of bells for something good. */
  chime: () => effect((rig, at, key) => [72, 76, 79, 84, 88].forEach((n, i) => hit(rig, rig.effects, "bell", n + key, at + i * 0.085, 0.1 + 0.012 * i))),
  /** A firework. Many at once would only be noise, so some are left out. */
  boom: () =>
    effect((rig, at) => {
      if (at - lastBoom < 0.09 && at >= lastBoom) return;
      lastBoom = at;
      const side = new StereoPannerNode(rig.ctx, { pan: Math.random() * 1.2 - 0.6 });
      side.connect(rig.effects);
      hit(rig, side, "boom", 52 + Math.random() * 14, at, 0.45 + Math.random() * 0.25);
    }),
};
