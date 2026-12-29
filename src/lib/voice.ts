import { LIMITS } from "./options";

/**
 * A spoken wish as it is sent and stored: 16 kHz, one channel, IMA ADPCM (4 bits a
 * sample), so 15 seconds take 120 kB. The page unpacks it itself, which is why it
 * plays on every phone. The server imports this file too, so it never touches `window`.
 *
 * The first 20 bytes are "WBV1", then little-endian numbers: the rate (4 bytes), the
 * number of samples (4), the first value (2), the first step (2) and a checksum (4).
 */
export const RATE = 16_000;
const HEAD = 20;
const MAGIC = 0x31564257;
const MOST = RATE * LIMITS.voiceSeconds;

// Written out, because the sender's and the reader's phone must agree on every digit.
const STEPS = [
  7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209,
  230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749,
  3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623,
  27086, 29794, 32767,
];
const MOVES = [-1, -1, -1, -1, 2, 4, 6, 8];
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
/** What a 4 bit code does: it moves the value up or down by a share of the step, and the step grows or shrinks. */
const nextValue = (value: number, step: number, code: number) => {
  const by = ((2 * (code & 7) + 1) * STEPS[step]) >> 3;
  return clamp(code & 8 ? value - by : value + by, -32768, 32767);
};
const nextStep = (step: number, code: number) => clamp(step + MOVES[code & 7], 0, STEPS.length - 1);

function checksum(bytes: Uint8Array) {
  let sum = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) if (i < 16 || i >= HEAD) sum = Math.imul(sum ^ bytes[i], 0x01000193);
  return sum >>> 0;
}

const AHEAD = 3;
/** Packs samples at 16 kHz, 15 seconds at most. */
export function packVoice(samples: Float32Array): Uint8Array<ArrayBuffer> {
  const count = Math.min(samples.length, MOST);
  const goal = Int16Array.from({ length: count }, (_, i) => Math.round(clamp(samples[i] || 0, -1, 1) * 32767));

  // The nearest code now is not always the best for what follows. Trying its neighbours
  // too, and looking three samples ahead, takes away a quarter of the hiss.
  let best = 0;
  const search = (i: number, value: number, step: number, ahead: number, limit: number) => {
    const gap = goal[i] - value;
    const near = Math.min(7, Math.floor((Math.abs(gap) * 4) / STEPS[step]));
    for (let turn = 0; turn < (ahead ? 3 : 1); turn++) {
      const size = turn === 2 ? near - 1 : near + turn;
      if (size < 0 || size > 7) continue;
      const code = gap < 0 ? size | 8 : size;
      const heard = nextValue(value, step, code);
      let miss = (goal[i] - heard) ** 2;
      if (miss < limit && ahead && i + 1 < count) miss += search(i + 1, heard, nextStep(step, code), ahead - 1, limit - miss);
      if (miss >= limit) continue;
      limit = miss;
      if (ahead === AHEAD) best = code;
    }
    return limit;
  };

  let value = goal[0] ?? 0;
  let step = STEPS.findIndex((s) => s * 2 >= Math.abs((goal[1] ?? value) - value));
  const bytes = new Uint8Array(HEAD + Math.ceil(count / 2));
  const head = new DataView(bytes.buffer);
  head.setUint32(0, MAGIC, true);
  head.setUint32(4, RATE, true);
  head.setUint32(8, count, true);
  head.setInt16(12, value, true);
  head.setUint16(14, step, true);
  for (let i = 0; i < count; i++) {
    search(i, value, step, AHEAD, Infinity);
    bytes[HEAD + (i >> 1)] |= i % 2 ? best << 4 : best;
    value = nextValue(value, step, best);
    step = nextStep(step, best);
  }
  head.setUint32(16, checksum(bytes), true);
  return bytes;
}

/** Strict, because the server uses it on files from strangers. */
export function isVoice(bytes: Uint8Array): boolean {
  if (bytes.length <= HEAD || bytes.length > LIMITS.voiceBytes) return false;
  const head = new DataView(bytes.buffer, bytes.byteOffset, HEAD);
  const count = head.getUint32(8, true);
  return (
    head.getUint32(0, true) === MAGIC &&
    head.getUint32(4, true) === RATE &&
    count <= MOST &&
    bytes.length === HEAD + Math.ceil(count / 2) &&
    head.getUint16(14, true) < STEPS.length &&
    (count % 2 === 0 || bytes[bytes.length - 1] < 16) &&
    head.getUint32(16, true) === checksum(bytes)
  );
}

/** Anything that is not a voice message comes back as no samples at all. */
export function unpackVoice(bytes: Uint8Array): { samples: Float32Array<ArrayBuffer>; rate: number; seconds: number } {
  if (!isVoice(bytes)) return { samples: new Float32Array(0), rate: RATE, seconds: 0 };
  const head = new DataView(bytes.buffer, bytes.byteOffset, HEAD);
  const samples = new Float32Array(head.getUint32(8, true));
  let value = head.getInt16(12, true);
  let step = head.getUint16(14, true);
  for (let i = 0; i < samples.length; i++) {
    const code = (bytes[HEAD + (i >> 1)] >> (i % 2 ? 4 : 0)) & 15;
    value = nextValue(value, step, code);
    step = nextStep(step, code);
    samples[i] = value / 32768;
  }
  return { samples, rate: RATE, seconds: samples.length / RATE };
}

/** How loud the sound is in each of `bars` equal parts, from 0 to 1, where 1 is the loudest part. */
export function peaks(samples: Float32Array, bars: number): number[] {
  const loud = Array.from({ length: bars }, (_, b) => {
    const from = Math.floor((b * samples.length) / bars);
    return rms(samples, from, Math.max(from + 1, Math.floor(((b + 1) * samples.length) / bars)));
  });
  const top = Math.max(...loud);
  return loud.map((l) => (top ? l / top : 0));
}
function rms(samples: Float32Array, from: number, to: number) {
  let sum = 0;
  for (let i = from; i < Math.min(to, samples.length); i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / (to - from));
}

// A sinc filter under a Blackman window, as a table: 16 waves to each side, 512 places in each.
const REACH = 16;
const FINE = 512;
let filter: Float32Array | undefined;
const makeFilter = () =>
  Float32Array.from({ length: REACH * FINE + 1 }, (_, i) => {
    const x = (Math.PI * i) / FINE;
    return (i ? Math.sin(x) / x : 1) * (0.42 + 0.5 * Math.cos(x / REACH) + 0.08 * Math.cos((2 * x) / REACH));
  });

/** Changes the sample rate. Tones that the lower rate cannot hold are filtered out, or they would come back as whistles. */
export function resample(input: Float32Array, from: number, to: number): Float32Array<ArrayBuffer> {
  const table = (filter ??= makeFilter());
  const pass = Math.min(1, to / from) * 0.92;
  const reach = REACH / pass;
  const stride = pass * FINE;
  const output = new Float32Array(Math.floor((input.length * to) / from));
  for (let i = 0; i < output.length; i++) {
    const middle = (i * from) / to;
    const first = Math.max(0, Math.ceil(middle - reach));
    const last = Math.min(input.length - 1, Math.floor(middle + reach));
    let place = (first - middle) * stride;
    let sum = 0;
    for (let k = first; k <= last; k++) {
      sum += input[k] * table[((place < 0 ? -place : place) + 0.5) | 0];
      place += stride;
    }
    output[i] = sum * pass;
  }
  return output;
}

const FRAME = RATE / 50; // 20 ms
const GOOD_LEVEL = 0.16;

/**
 * Gets a recording at 16 kHz ready to send: takes out rumble, cuts the silence at both
 * ends and raises a quiet voice to a good level. Null when nobody can be heard in it.
 */
export function tidyVoice(input: Float32Array): Float32Array<ArrayBuffer> | null {
  const sound = new Float32Array(input.length);
  for (let i = 1; i < input.length; i++) sound[i] = (input[i] || 0) - (input[i - 1] || 0) + 0.97 * sound[i - 1];

  const levels = Array.from({ length: Math.floor(sound.length / FRAME) }, (_, f) => rms(sound, f * FRAME, (f + 1) * FRAME));
  const sorted = [...levels].sort((a, b) => b - a);
  const loud = sorted.slice(0, 15).reduce((sum, l) => sum + l, 0) / 15;
  const quiet = sorted[Math.floor(sorted.length * 0.9)] ?? 0;
  // A steady hum has no syllables: its loud parts are hardly louder than its quiet ones.
  if (loud < 0.0015 || (loud < 0.02 && loud < quiet * 2.5)) return null;

  const enough = clamp(quiet * 2.5, loud * 0.05, loud * 0.3);
  // One loud moment is only a finger on the phone, so its neighbours have to be loud as well.
  const spoken = levels.map((l, f) => l > enough && [levels[f - 2], levels[f - 1], levels[f + 1], levels[f + 2]].filter((n) => n > enough).length > 1);
  const first = spoken.indexOf(true);
  const last = spoken.lastIndexOf(true);
  if (last - first < 7) return null;

  const from = Math.max(0, first - 6) * FRAME;
  const output = sound.slice(from, (last + 13) * FRAME);
  const voiced = levels.filter((_, f) => spoken[f]);
  const gain = Math.min(40, GOOD_LEVEL / Math.sqrt(voiced.reduce((sum, l) => sum + l * l, 0) / voiced.length));
  for (let i = 0; i < output.length; i++) {
    const x = output[i] * gain * Math.min(1, i / 160, (output.length - i) / 800);
    // Rounds off the loudest moments instead of cutting them.
    output[i] = Math.abs(x) < 0.8 ? x : Math.sign(x) * (0.8 + 0.18 * Math.tanh((Math.abs(x) - 0.8) / 0.18));
  }
  return output;
}
