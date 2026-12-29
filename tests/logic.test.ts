import { beforeAll, describe, expect, it } from "vitest";
import * as auth from "@/lib/auth";
import { BLANK } from "@/lib/options";
import { isTimeZone, localYear, unlockAt } from "@/lib/unlock";
import { createBoxSchema, giftSchema } from "@/lib/validation";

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
  it("rejects invalid zones", () => {
    expect(isTimeZone("Mars/Base")).toBe(false);
    expect(createBoxSchema.safeParse({ name: "A", greeting: "", theme: "gold", timezone: "Mars/Base" }).success).toBe(false);
  });
});

describe("codes and sessions", () => {
  it("accepts a code however it is typed", () => {
    const code = auth.newCode();
    expect(code).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    expect(auth.hashCode(` ${code.toLowerCase().replaceAll("-", " ")} `)).toBe(auth.hashCode(code));
    expect(auth.hashCode(code)).not.toContain(auth.normalizeCode(code));
  });
  it("rejects altered sessions", () => {
    const s = auth.signSession("box-a");
    expect(auth.readSession(s)).toBe("box-a");
    expect(auth.readSession(s.replace("box-a", "box-b"))).toBeNull();
    expect(auth.readSession("box-a")).toBeNull();
    expect(auth.readSession(undefined)).toBeNull();
  });
});

describe("gift form", () => {
  const card = { design: "rose", sticker: "diya", font: "fancy", title: "", song: "none", custom: null } as const;
  const gift = { slug: "abc", type: "star" as const, card, message: "Hi", anonymous: false, name: "Asha" };
  it("drops the name of an anonymous sender", () => {
    const out = giftSchema.parse({ ...gift, anonymous: true });
    expect(JSON.stringify(out)).not.toContain("Asha");
    expect(out.senderName).toBeNull();
  });
  it("enforces the limits", () => {
    expect(giftSchema.safeParse({ ...gift, message: "a".repeat(500) }).success).toBe(true);
    expect(giftSchema.safeParse({ ...gift, message: "a".repeat(501) }).success).toBe(false);
    expect(giftSchema.safeParse({ ...gift, message: "  \u0000 " }).success).toBe(false);
    expect(giftSchema.safeParse({ ...gift, name: "" }).success).toBe(false);
  });
  it("checks the card and fills in an empty title", () => {
    expect(giftSchema.parse(gift).card.title).toBe("Happy New Year");
    expect(giftSchema.safeParse({ ...gift, card: { ...card, title: "a".repeat(41) } }).success).toBe(false);
    expect(giftSchema.safeParse({ ...gift, card: { ...card, design: "nope" } }).success).toBe(false);
    expect(giftSchema.safeParse({ ...gift, card: { ...card, song: "nope" } }).success).toBe(false);
    const own = (points: number[]) => ({ ...gift, card: { ...card, custom: { ...BLANK, strokes: [{ color: "red" as const, points }] } } });
    expect(giftSchema.safeParse(own([1, 2, 3, 4])).success).toBe(true);
    expect(giftSchema.safeParse(own([1, 2, 3, 999])).success).toBe(false);
    expect(giftSchema.safeParse(own(Array(4001).fill(1))).success).toBe(false);
  });
  it("keeps line breaks in messages", () => {
    expect(giftSchema.parse({ ...gift, message: "a\r\nb" }).message).toBe("a\nb");
  });
});
