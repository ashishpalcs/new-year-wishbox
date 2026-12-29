import { describe, expect, it } from "vitest";
import { LIMITS } from "@/lib/options";
import { isJpeg, jpegSize } from "@/lib/photo";
import { isVoice, packVoice, peaks, RATE, resample, tidyVoice, unpackVoice } from "@/lib/voice";

/** The same "random" numbers on every run. */
const dice = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2 ** 31 - 1;
};
const tone = (seconds: number, hertz: number, size = 0.5, rate = RATE) => Float32Array.from({ length: seconds * rate }, (_, i) => size * Math.sin((2 * Math.PI * hertz * i) / rate));
const level = (s: Float32Array) => Math.sqrt(s.reduce((sum, v) => sum + v * v, 0) / s.length);
/** Syllables with pauses between them, with silence around them. */
const speech = (size: number, before = 1, after = 1) => {
  const roll = dice(5);
  return Float32Array.from({ length: (before + 3 + after) * RATE }, (_, i) => {
    const t = i / RATE - before;
    const word = t > 0 && t < 3 ? Math.max(0, Math.sin(t * 16)) : 0;
    return size * word * (Math.sin(t * 1100) + 0.5 * Math.sin(t * 3300)) + size * 0.002 * roll();
  });
};
/** Signal to noise in decibels. */
const quality = (before: Float32Array, after: Float32Array) => 20 * Math.log10(level(before) / level(before.map((v, i) => v - after[i])));

describe("a packed voice", () => {
  it("sounds like the original", () => {
    const roll = dice(1);
    const hiss = Float32Array.from({ length: RATE }, () => roll() * 0.3);
    for (const [sound, least] of [[tone(1, 440), 30], [tone(1, 3000), 15], [speech(0.3), 20], [hiss, 8]] as const) {
      const back = unpackVoice(packVoice(sound));
      expect(back.rate).toBe(RATE);
      expect(back.samples.length).toBe(sound.length);
      expect(quality(sound, back.samples)).toBeGreaterThan(least);
    }
  });

  it("stays under the limits, however long the recording is", () => {
    const bytes = packVoice(tone(20, 300));
    expect(bytes.length).toBeLessThan(LIMITS.voiceBytes);
    expect(isVoice(bytes)).toBe(true);
    expect(unpackVoice(bytes).seconds).toBe(LIMITS.voiceSeconds);
  });

  it("survives broken numbers and odd lengths", () => {
    for (const sound of [[NaN, Infinity, -Infinity, 5, -5], [0.5], [0, 0, 0]]) {
      const bytes = packVoice(Float32Array.from(sound));
      expect(isVoice(bytes)).toBe(true);
      const { samples } = unpackVoice(bytes);
      expect(samples.length).toBe(sound.length);
      expect(samples.every((s) => s >= -1 && s <= 1)).toBe(true);
    }
  });

  it("is read right from the middle of a larger buffer", () => {
    const bytes = packVoice(tone(0.1, 440));
    const inside = new Uint8Array(bytes.length + 7);
    inside.set(bytes, 3);
    expect(unpackVoice(inside.subarray(3, 3 + bytes.length)).samples).toEqual(unpackVoice(bytes).samples);
  });

  it("refuses everything else without failing", () => {
    const good = packVoice(tone(0.05, 440));
    const roll = dice(9);
    const change = (at: number, by = 1) => good.map((b, i) => (i === at ? b ^ by : b));
    const huge = good.slice();
    new DataView(huge.buffer).setUint32(8, 0xffffffff, true);
    const bad = [
      new Uint8Array(0),
      new Uint8Array(20),
      packVoice(new Float32Array(0)),
      good.subarray(0, good.length - 1),
      Uint8Array.from([...good, 0]),
      new Uint8Array(LIMITS.voiceBytes + 1),
      huge,
      ...Array.from({ length: 21 }, (_, i) => change(i, 0x80)),
      ...Array.from({ length: 200 }, (_, n) => Uint8Array.from({ length: n * 3 }, () => (roll() + 1) * 128)),
    ];
    for (const bytes of bad) {
      expect(isVoice(bytes)).toBe(false);
      expect(unpackVoice(bytes)).toMatchObject({ seconds: 0, rate: RATE });
    }
  });
});

describe("a recording", () => {
  it("loses the silence at both ends", () => {
    const tidy = tidyVoice(speech(0.3, 3, 4))!;
    expect(tidy.length / RATE).toBeGreaterThan(2.8);
    expect(tidy.length / RATE).toBeLessThan(3.7);
  });

  it("is raised when it is quiet, and never cut off when it is loud", () => {
    const levels = [0.02, 0.1, 0.6].map((size) => {
      const tidy = tidyVoice(speech(size))!;
      expect(tidy.every((s) => Math.abs(s) < 1)).toBe(true);
      return level(tidy);
    });
    expect(Math.max(...levels) / Math.min(...levels)).toBeLessThan(1.3);
    expect(levels[0]).toBeGreaterThan(0.08);
  });

  it("counts as empty when nobody speaks", () => {
    const roll = dice(3);
    const click = new Float32Array(RATE * 2);
    click.fill(0.5, RATE, RATE + 200);
    for (const sound of [new Float32Array(0), new Float32Array(100), new Float32Array(RATE * 3), tone(3, 100, 0.01), new Float32Array(RATE * 2).map(() => roll() * 0.004), click]) expect(tidyVoice(sound)).toBeNull();
  });

  it("keeps its tones at another sample rate, without new ones", () => {
    for (const rate of [44_100, 48_000]) {
      const low = resample(tone(0.5, 1000, 0.5, rate), rate, RATE);
      expect(low.length).toBe(RATE / 2);
      expect(quality(tone(0.5, 1000).subarray(200, 7800), low.subarray(200, 7800))).toBeGreaterThan(40);
      expect(level(resample(tone(0.5, 11_000, 0.5, rate), rate, RATE).subarray(200, 7800))).toBeLessThan(0.002);
    }
  });

  it("has a picture whose loudest bar is 1", () => {
    const loud = peaks(Float32Array.from({ length: 1000 }, (_, i) => (i < 500 ? 0.1 : 0.4)), 10);
    expect(loud.length).toBe(10);
    expect(loud[0]).toBeCloseTo(0.25);
    expect(loud[9]).toBe(1);
    expect(peaks(new Float32Array(0), 4)).toEqual([0, 0, 0, 0]);
    expect(peaks(new Float32Array(3), 4)).toEqual([0, 0, 0, 0]);
  });
});

describe("a photo", () => {
  const part = (kind: number, ...body: number[]) => [0xff, kind, (body.length + 2) >> 8, (body.length + 2) & 255, ...body];
  const size = (width: number, height: number, kind = 0xc0, bits = 8) => part(kind, bits, height >> 8, height & 255, width >> 8, width & 255, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1);
  const START = [0xff, 0xd8];
  const TABLES = part(0xdb, ...Array(65).fill(1));
  const CODES = part(0xc4, ...Array(20).fill(0));
  const PICTURE = [...part(0xda, 3, 1, 0, 2, 0x11, 3, 0x11, 0, 63, 0), 1, 2, 3, 4];
  const END = [0xff, 0xd9];
  const jpeg = (...parts: number[][]) => Uint8Array.from(parts.flat());
  const good = jpeg(START, part(0xe0, 74, 70, 73, 70, 0), TABLES, size(800, 600), CODES, PICTURE, END);

  it("is known by its parts, and its size is read without opening it", () => {
    expect(isJpeg(good)).toBe(true);
    expect(jpegSize(good)).toEqual({ width: 800, height: 600 });
    const progressive = jpeg(START, TABLES, [0xff], size(65_535, 1, 0xc2), CODES, PICTURE, END);
    expect(isJpeg(progressive)).toBe(true);
    expect(jpegSize(progressive)).toEqual({ width: 65_535, height: 1 });
  });

  it("is refused when a part is missing or wrong", () => {
    for (const bytes of [
      new Uint8Array(0),
      jpeg(START, END),
      jpeg(START, size(800, 600), CODES, PICTURE, END),
      jpeg(START, TABLES, size(800, 600), PICTURE, END),
      jpeg(START, TABLES, CODES, PICTURE, END),
      jpeg(START, TABLES, size(0, 600), CODES, PICTURE, END),
      jpeg(START, TABLES, size(800, 600, 0xc0, 12), CODES, PICTURE, END),
      jpeg(START, TABLES, size(800, 600), size(9, 9), CODES, PICTURE, END),
      jpeg(START, TABLES, size(800, 600, 0xc9), CODES, PICTURE, END),
      jpeg(START, [60, 115, 118, 103], TABLES, size(800, 600), CODES, PICTURE, END),
      new TextEncoder().encode("<script>alert(1)</script>"),
      Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]),
    ])
      expect(isJpeg(bytes)).toBe(false);
    for (let n = 0; n < good.length; n++) expect(isJpeg(good.subarray(0, n))).toBe(false);
  });

  it("never fails on random bytes", () => {
    const roll = dice(7);
    for (let n = 0; n < 500; n++) {
      const bytes = Uint8Array.from([...START, ...Array.from({ length: n }, () => (roll() > 0 ? 0xff : (roll() + 1) * 128))]);
      expect(() => [isJpeg(bytes), jpegSize(bytes)]).not.toThrow();
    }
  });
});
