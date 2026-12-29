import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { addSticker, begin, change, contrast, finishLine, firstCard, inkLeft, inkLevel, isReadable, MOODS, PLACES, readableInk, readablePen, restart, settle, surprise, thin, toCustom, touched, undo } from "@/lib/card-tools";
import { BLANK, CARD_KEYS, DEFAULT_TITLE, LIMITS, PAINT_KEYS, type Card, type Custom } from "@/lib/options";
import { READY } from "@/lib/ready-cards";
import { SONGS } from "@/lib/songs";
import { cardToSendSchema } from "@/lib/validation";

/** What the server says about a card. */
const check = (card: Card) => cardToSendSchema.safeParse({ id: randomUUID(), card, message: "Hello", promise: "", photo: null, voice: null, to: "", name: "Asha", preview: null });
const own = (custom: Partial<Custom> = {}): Custom => ({ ...BLANK, ...custom });
const ready = (r: (typeof READY)[number]): Card => ({ design: r.design, sticker: r.sticker, font: r.font, title: r.title, song: r.song, custom: null });
/** The same numbers on every run (mulberry32). */
function dice(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

describe("ready-made cards", () => {
  it("are all accepted by the server", () => {
    for (const r of READY) expect(check(ready(r)).success, r.name).toBe(true);
  });
  it("use every design, and no two look the same", () => {
    expect(new Set(READY.map((r) => r.design)).size).toBe(CARD_KEYS.length);
    for (const key of ["name", "title", "message"] as const) expect(new Set(READY.map((r) => r[key])).size, key).toBe(READY.length);
    // The wish of a card is found again by these three.
    expect(new Set(READY.map((r) => `${r.design} ${r.sticker} ${r.font}`)).size).toBe(READY.length);
  });
  it("have short warm wishes, some in Hindi", () => {
    for (const { message } of READY) {
      expect(message.length).toBeLessThan(200);
      expect(message.replaceAll("Happy New Year!", "")).not.toMatch(/[!–—]/);
    }
    expect(READY.filter((r) => /[ऀ-ॿ]/.test(r.message)).length).toBeGreaterThanOrEqual(4);
  });
  it("use every song", () => {
    expect(new Set(READY.map((r) => r.song))).toEqual(new Set(SONGS.map((s) => s.key)));
  });
  it("begin with the first one", () => {
    expect(firstCard()).toEqual(ready(READY[0]));
    expect(firstCard()).not.toBe(firstCard());
  });
});

describe("making a ready-made card your own", () => {
  it("keeps its look, readable and within the limits", () => {
    for (const r of READY) {
      const card = ready(r);
      const custom = toCustom(card);
      expect(custom, r.name).toMatchObject({ base: r.design, pattern: r.design, place: "middle", strokes: [] });
      expect(custom.stickers.map((s) => s.type)).toEqual([r.sticker]);
      expect(isReadable(custom), r.name).toBe(true);
      expect(check({ ...card, custom }).success, r.name).toBe(true);
    }
  });
  it("makes room for the longest title", () => {
    for (const title of ["", "W".repeat(LIMITS.title), "नया साल मुबारक हो आप सबको बहुत प्यार से"]) expect(check({ ...firstCard(), title, custom: toCustom({ ...firstCard(), title }) }).success, title).toBe(true);
  });
  it("leaves a card alone that already is", () => {
    const custom = own();
    expect(toCustom({ ...firstCard(), custom })).toBe(custom);
  });
});

describe("surprise me", () => {
  const good = (card: Card) => {
    const r = check(card);
    expect(r.success, `${card.title}: ${r.error?.issues[0]?.path}`).toBe(true);
    expect(isReadable(card.custom!), card.title).toBe(true);
    expect(card.custom!.stickers.length).toBeGreaterThanOrEqual(3);
    expect(card.custom!.stickers.length).toBeLessThanOrEqual(5);
    expect(card.song).not.toBe("none");
    expect(card.title.trim()).not.toBe("");
  };
  it("works at both ends of chance", () => {
    for (const n of [0, 0.25, 0.5, 0.75, 1 - Number.EPSILON]) good(surprise(() => n));
  });
  it("gives the same card for the same numbers", () => {
    expect(surprise(dice(7))).toEqual(surprise(dice(7)));
  });
  it("is good a thousand times, and rarely the same", () => {
    const random = dice(2027);
    const cards = Array.from({ length: 1000 }, () => surprise(random));
    cards.forEach(good);
    expect(new Set(cards.map((c) => JSON.stringify(c))).size).toBeGreaterThan(150);
    expect(new Set(cards.map((c) => c.custom!.pattern)).size).toBe(CARD_KEYS.length);
  });
  it("reads well in every mood, with stickers within the limits", () => {
    for (const { paper: [bg, blend, ink], patterns } of MOODS) for (const pattern of patterns) expect(isReadable(own({ bg, blend, ink, pattern })), `${bg} ${blend} ${ink}`).toBe(true);
    for (const spots of Object.values(PLACES).flat()) for (const [, , size, , which] of spots) expect(size >= 20 && size <= 120 && which < 3).toBe(true);
  });
});

describe("colours", () => {
  it("measures contrast like everyone else", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#ffffff", "#000000")).toBeCloseTo(21, 5);
    expect(contrast("#d43326", "#d43326")).toBe(1);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });
  it("keeps clear lettering, and changes what cannot be read", () => {
    expect(readableInk(own({ bg: "cream", ink: "red" }))).toBe("red");
    expect(readableInk(own({ bg: "cream", ink: "cream" }))).not.toBe("cream");
  });
  it("respects a colour chosen in spite of the warning", () => {
    expect(readableInk(own({ bg: "cream", ink: "peach" }), true)).toBe("peach");
  });
  it("finds a lettering and a pen for every paper", () => {
    for (const bg of PAINT_KEYS) {
      for (const blend of [null, ...PAINT_KEYS]) {
        const custom = own({ bg, blend, ink: bg });
        // A fade from black to cream can defeat every colour. Otherwise a clear one is found.
        const possible = PAINT_KEYS.some((ink) => ["gold", "cream", "wine", "black"].includes(ink) && isReadable({ ...custom, ink }));
        expect(isReadable({ ...custom, ink: readableInk(custom) }), `${bg} ${blend}`).toBe(possible || isReadable(custom));
        if (!blend) expect(possible, bg).toBe(true);
        expect(PAINT_KEYS).toContain(readablePen(custom));
      }
    }
  });
});

describe("stickers", () => {
  it("stay within the limits", () => {
    expect(settle({ type: "sun", x: -9, y: 999.4, size: 3, turn: 540 })).toEqual({ type: "sun", x: 0, y: 250, size: 20, turn: -180 });
    expect(settle({ type: "sun", x: 10.6, y: 20.2, size: 500, turn: -190 })).toEqual({ type: "sun", x: 11, y: 20, size: 120, turn: 170 });
    for (let turn = -1000; turn <= 1000; turn += 7) expect(Math.abs(settle({ type: "sun", x: 0, y: 0, size: 40, turn }).turn)).toBeLessThanOrEqual(180);
  });
  it("find free places, up to the last one", () => {
    let stickers: Custom["stickers"] = [];
    for (let i = 0; i < LIMITS.stickers; i++) stickers = addSticker(stickers, "heart");
    expect(new Set(stickers.slice(0, 12).map((s) => `${s.x} ${s.y}`)).size).toBe(12);
    expect(check({ ...firstCard(), custom: own({ stickers }) }).success).toBe(true);
  });
});

describe("undo and start again", () => {
  const start: Card = { ...firstCard(), custom: own() };
  const paint = (bg: Custom["bg"]) => ({ custom: own({ bg }) });
  it("goes back step by step, and no further than the start", () => {
    const w = change(change(begin(start), paint("gold")), paint("pink"));
    expect(undo(w).card.custom!.bg).toBe("gold");
    expect(undo(undo(w)).card).toEqual(start);
    expect(touched(undo(undo(w)))).toBe(false);
    expect(undo(undo(undo(w))).card).toEqual(start);
  });
  it("takes a typed title back in one go", () => {
    let w = change(begin(start), paint("gold"));
    for (const title of ["M", "Ma", "Maa"]) w = change(w, { title }, "title");
    expect(w.card.title).toBe("Maa");
    expect(undo(w).card).toMatchObject({ title: start.title, custom: { bg: "gold" } });
    // After an undo, typing begins a new step.
    expect(undo(change(undo(w), { title: "P" }, "title")).card.title).toBe(start.title);
  });
  it("leaves the song alone", () => {
    const w = change(begin(start), paint("gold"));
    const tuned = { ...w, card: { ...w.card, song: "none" } };
    expect(undo(tuned).card.song).toBe("none");
    expect(restart(tuned).card.song).toBe("none");
  });
  it("can undo starting again", () => {
    const w = change(begin(start), { title: "Maa", ...paint("gold") });
    expect(touched(w)).toBe(true);
    expect(restart(w).card).toEqual(start);
    expect(touched(restart(w))).toBe(false);
    expect(undo(restart(w)).card).toEqual(w.card);
  });
  it("does not remember for ever", () => {
    let w = begin(start);
    for (let i = 0; i < 300; i++) w = change(w, { title: `${i}` });
    expect(w.past.length).toBe(100);
  });
});

describe("drawing", () => {
  const wave = (n: number, tall = 80) => Array.from({ length: n }, (_, i) => [(i / (n - 1)) * 200, 125 + tall * Math.sin(i / 9)]).flat();
  it("keeps the ends and drops what a line does not need", () => {
    expect(thin([0, 0, 5, 0.1, 10, 0, 15, 0.1, 20, 0], 0.5)).toEqual([0, 0, 20, 0]);
    expect(thin([0, 0, 10, 10, 20, 0], 0.5)).toEqual([0, 0, 10, 10, 20, 0]);
    // A closed ring begins and ends in the same place.
    expect(thin([0, 0, 10, 0, 10, 10, 0, 10, 0, 0], 0.5).length).toBe(10);
  });
  it("makes whole numbers within the card", () => {
    const line = finishLine([-30.5, -4, 100.4, 300, 260, 12.7], LIMITS.points);
    expect(line).toEqual([0, 0, 100, 250, 200, 13]);
  });
  it("turns a tap into a dot", () => {
    expect(finishLine([50.2, 60.4, 50.3, 60.3], LIMITS.points)).toEqual([50, 60, 50, 60]);
    expect(finishLine([50.2, 60.4], LIMITS.points)).toEqual([50, 60, 50, 60]);
  });
  it("fits a wild line into any ink that is left", () => {
    const wild = wave(4000);
    for (const room of [4, 5, 51, 400, LIMITS.points]) {
      const points = finishLine(wild, room);
      expect(points.length).toBeLessThanOrEqual(room);
      expect(points.length).toBeGreaterThanOrEqual(4);
      expect(points.length % 2).toBe(0);
      expect(check({ ...firstCard(), custom: own({ strokes: [{ color: "red", pen: "glitter", points }] }) }).success).toBe(true);
    }
  });
  it("knows when the ink is used up, and the server agrees until then", () => {
    let custom = own();
    expect(inkLevel(custom)).toBe(1);
    while (inkLeft(custom)) custom = { ...custom, strokes: [...custom.strokes, { color: "gold", pen: "fine", points: finishLine(wave(900), inkLeft(custom)) }] };
    expect(check({ ...firstCard(), custom }).success).toBe(true);
    const dots = own({ strokes: Array.from({ length: LIMITS.strokes }, () => ({ color: "gold" as const, points: [1, 1, 1, 1] })) });
    expect(inkLeft(dots)).toBe(0);
    expect(inkLevel(dots)).toBe(0);
    expect(check({ ...firstCard(), custom: dots }).success).toBe(true);
    expect(check({ ...firstCard(), custom: own({ strokes: [...dots.strokes, ...dots.strokes] }) }).success).toBe(false);
  });
});

it("an empty title becomes the usual one", () => {
  const r = check({ ...firstCard(), title: "  " });
  expect(r.success && r.data.card.title).toBe(DEFAULT_TITLE);
});
