import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import * as auth from "@/lib/auth";
import { googleCalendar, icsFile } from "@/lib/calendar";
import { BLANK, LIMITS, PLAIN_LOOK } from "@/lib/options";
import { isTimeZone, localYear, newYear, unlockAt } from "@/lib/unlock";
import { boxSchema, cardToSendSchema, createBoxSchema, giftSchema, previewSchema } from "@/lib/validation";
import { packVoice } from "@/lib/voice";

beforeAll(() => {
  process.env.APP_SECRET = "x".repeat(32);
});

describe("unlock time", () => {
  it.each([
    ["Asia/Kolkata", "2026-12-31T18:30:00.000Z"],
    ["America/New_York", "2027-01-01T05:00:00.000Z"],
    ["Pacific/Auckland", "2026-12-31T11:00:00.000Z"],
  ])("December in %s", (tz, expected) => {
    expect(unlockAt(new Date("2026-12-29T10:00:00Z"), tz).toISOString()).toBe(expected);
  });
  it("January boxes are already open", () => {
    const now = new Date("2027-01-10T10:00:00Z");
    expect(unlockAt(now, "Asia/Kolkata").toISOString()).toBe("2026-12-31T18:30:00.000Z");
  });
  it("February boxes wait for the next New Year", () => {
    expect(unlockAt(new Date("2027-02-01T10:00:00Z"), "Asia/Kolkata").toISOString()).toBe("2027-12-31T18:30:00.000Z");
  });
  it("uses the owner's date, not UTC", () => {
    // 1 January in Auckland, still 31 December in New York
    const now = new Date("2026-12-31T12:00:00Z");
    expect(unlockAt(now, "Pacific/Auckland") <= now).toBe(true);
    expect(unlockAt(now, "America/New_York") > now).toBe(true);
    expect(localYear(unlockAt(now, "America/New_York"), "America/New_York")).toBe(2027);
  });
  it("wishes for the coming year in December, and for this one in January", () => {
    expect(newYear(new Date(2026, 11, 29))).toBe(2027);
    expect(newYear(new Date(2027, 0, 20))).toBe(2027);
    expect(newYear(new Date(2027, 1, 1))).toBe(2028);
  });
});

describe("codes and sessions", () => {
  it("accepts a code however it is typed", () => {
    const code = auth.newCode();
    expect(code).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    expect(auth.hashCode(` ${code.toLowerCase().replaceAll("-", " ")} `)).toBe(auth.hashCode(code));
    expect(auth.hashCode(code)).not.toContain(auth.normalizeCode(code));
  });
  it("takes only codes that look like ours from a phone", () => {
    expect(auth.isCode(auth.newCode())).toBe(true);
    for (const wrong of ["", "ABCD-EFGH-JKM", "abcd-efgh-jkmn", "ABCD-EFGH-JKLM", "ABCDEFGHJKMN", " ABCD-EFGH-JKMN", "ABCD-EFGH-JKMN\n", null, 1]) expect(auth.isCode(wrong)).toBe(false);
  });
  it("rejects altered sessions", () => {
    const s = auth.signSession({ id: "box-a", version: 0 });
    expect(s).toBe(`box-a.${auth.keyedHash("session", "box-a")}`); // as signed since the first version
    expect(auth.readSession(s)).toEqual({ id: "box-a", version: 0 });
    const newer = auth.signSession({ id: "box-a", version: 2 });
    expect(auth.readSession(newer)).toEqual({ id: "box-a", version: 2 });
    expect(auth.readSession(newer.replace(".2.", ".3."))).toBeNull();
    expect(auth.readSession(newer.replace(".2.", "."))).toBeNull();
    expect(auth.readSession(s.replace("box-a.", "box-a.0."))).toBeNull();
    expect(auth.readSession(s.replace("box-a", "box-b"))).toBeNull();
    expect(auth.readSession("box-a")).toBeNull();
    expect(auth.readSession(undefined)).toBeNull();
  });
});

describe("box form", () => {
  const box = { name: "Asha", greeting: "", look: PLAIN_LOOK };
  it("needs a name, and keeps to the known looks", () => {
    expect(boxSchema.safeParse(box).success).toBe(true);
    expect(boxSchema.safeParse({ ...box, name: "  " }).success).toBe(false);
    expect(boxSchema.safeParse({ ...box, greeting: "a".repeat(LIMITS.greeting + 1) }).success).toBe(false);
    expect(boxSchema.safeParse({ ...box, look: { ...PLAIN_LOOK, wrap: "foil" } }).success).toBe(false);
  });
  it("rejects invalid time zones", () => {
    expect(isTimeZone("Mars/Base")).toBe(false);
    expect(createBoxSchema.safeParse({ ...box, timezone: "Asia/Kolkata" }).success).toBe(true);
    expect(createBoxSchema.safeParse({ ...box, timezone: "Mars/Base" }).success).toBe(false);
  });
});

/** The smallest file that has the shape of a JPEG picture of this size. */
const jpeg = (width: number, height: number, padding = 0) =>
  new Uint8Array([
    0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0,
    0xff, 0xdb, 0, 3, 0, 0xff, 0xc4, 0, 3, 0, // its tables, left empty
    0xff, 0xc0, 0, 11, 8, height >> 8, height & 255, width >> 8, width & 255, 1, 1, 0x11, 0,
    0xff, 0xda, 0, 8, 1, 1, 0, 0, 63, 0, 0x12, ...Array<number>(padding).fill(0), 0xff, 0xd9,
  ]);
const speech = () => packVoice(Float32Array.from({ length: 8000 }, (_, i) => Math.sin(i / 9) / 2));

const card = { design: "rose", sticker: "diya", font: "fancy", title: "", song: "none", custom: null } as const;
const wish = { id: randomUUID(), card, message: "Hi", promise: "", photo: null, voice: null };

describe("gift form", () => {
  const gift = { ...wish, slug: "abc", type: "star" as const, anonymous: false, name: "Asha" };
  const ok = (change: object) => giftSchema.safeParse({ ...gift, ...change }).success;

  it("drops the name of an anonymous sender", () => {
    const out = giftSchema.parse({ ...gift, anonymous: true });
    expect(JSON.stringify(out)).not.toContain("Asha");
    expect(out.senderName).toBeNull();
    expect(ok({ name: "", anonymous: true })).toBe(true);
    expect(ok({ name: "" })).toBe(false);
  });
  it("enforces the limits", () => {
    expect(ok({ message: "a".repeat(500) })).toBe(true);
    expect(ok({ message: "a".repeat(501) })).toBe(false);
    expect(ok({ promise: "a".repeat(61) })).toBe(false);
    expect(ok({ name: "a".repeat(41) })).toBe(false);
    expect(ok({ id: "1; drop table gifts" })).toBe(false);
    expect(ok({ type: "nope" })).toBe(false);
  });
  it("wants a wish in words or in a voice", () => {
    expect(ok({ message: "  \u0000 " })).toBe(false);
    expect(ok({ message: "", voice: speech() })).toBe(true);
    expect(giftSchema.parse({ ...gift, promise: "  " }).promise).toBeNull();
  });
  it("takes only real, small photos and recordings", () => {
    expect(ok({ photo: jpeg(800, 600) })).toBe(true);
    expect(ok({ photo: jpeg(9000, 9000) })).toBe(false); // would fill a phone's memory
    expect(ok({ photo: jpeg(800, 600, LIMITS.photoBytes) })).toBe(false);
    expect(ok({ photo: new TextEncoder().encode("<script>alert(1)</script>") })).toBe(false);
    expect(ok({ photo: "data:image/jpeg;base64,AAAA" })).toBe(false);
    expect(ok({ voice: jpeg(10, 10) })).toBe(false);
    expect(ok({ voice: speech().slice(0, 100) })).toBe(false);
  });
  it("checks the card and fills in an empty title", () => {
    expect(giftSchema.parse(gift).card.title).toBe("Happy New Year");
    expect(ok({ card: { ...card, title: "a".repeat(41) } })).toBe(false);
    expect(ok({ card: { ...card, design: "nope" } })).toBe(false);
    expect(ok({ card: { ...card, song: "nope" } })).toBe(false);
    const own = (...points: number[][]) => ({ card: { ...card, custom: { ...BLANK, strokes: points.map((p) => ({ color: "red", points: p })) } } });
    expect(ok(own([1, 2, 3, 4]))).toBe(true);
    expect(ok(own([1, 2, 3, 999]))).toBe(false);
    expect(ok(own(Array(LIMITS.points).fill(1)))).toBe(true);
    expect(ok(own(Array(LIMITS.points).fill(1), [1, 2, 3, 4]))).toBe(false); // too much in all
  });
  it("keeps line breaks in messages", () => {
    expect(giftSchema.parse({ ...gift, message: "a\r\nb" }).message).toBe("a\nb");
  });
  it("removes half an emoji, which the database refuses", () => {
    const out = giftSchema.parse({ ...gift, message: "hi \ud83c", card: { ...card, title: "\udf89 yes 🎉" } });
    expect([out.message, out.card.title]).toEqual(["hi", "yes 🎉"]);
  });
});

describe("a card sent on its own", () => {
  const sent = { ...wish, to: "", name: "Ravi", preview: null };
  it("needs to say who it is from", () => {
    expect(cardToSendSchema.parse({ ...sent, to: " Dadi " })).toMatchObject({ toName: "Dadi", senderName: "Ravi", preview: null });
    expect(cardToSendSchema.safeParse({ ...sent, name: "" }).success).toBe(false);
    expect(cardToSendSchema.safeParse({ ...sent, message: "" }).success).toBe(false);
  });
  it("is still sent when only its preview is wrong", () => {
    expect(cardToSendSchema.parse({ ...sent, preview: jpeg(5000, 5000) }).preview).toBeNull();
    expect(cardToSendSchema.parse({ ...sent, preview: jpeg(1000, 525) }).preview).toHaveLength(jpeg(1000, 525).length);
    expect(previewSchema.safeParse(jpeg(1000, 525, LIMITS.previewBytes)).success).toBe(false);
  });
});

describe("the reminder", () => {
  const reminder = { title: "Open my wish box", details: "It opens at midnight; ready, set: https://example.com/my-box?with=a&long=address", at: Date.UTC(2026, 11, 31, 18, 30) };
  it("starts five minutes early, in every calendar", () => {
    expect(new URL(googleCalendar(reminder)).searchParams.get("dates")).toBe("20261231T182500Z/20261231T184500Z");
    expect(icsFile(reminder, "x")).toContain("DTSTART:20261231T182500Z\r\n");
  });
  it("follows the rules for calendar files", () => {
    const file = icsFile({ ...reminder, title: "नया साल मुबारक ".repeat(8) }, "x");
    for (const line of file.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(file.replaceAll("\r\n ", "")).toContain("It opens at midnight\\; ready\\, set: https://example.com/my-box?with=a&long=address");
    expect(file.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
});
