import { afterEach, describe, expect, it, vi } from "vitest";
import { copyText, isApple, isInApp, mainLabel, nextStep, outcome, readPhone, savedText, saveFile, shareData, shareFile, waitText, type Phone } from "@/lib/share";
import { statusText } from "@/lib/share-text";

const ANDROID = "Mozilla/5.0 (Linux; Android 14; 23053RN02A) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36";
const INSTAGRAM = "Mozilla/5.0 (Linux; Android 14; 23053RN02A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/138.0.0.0 Mobile Safari/537.36 Instagram 390.0.0.0 Android";
const FACEBOOK = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/512.0.0;FBLC/en_GB]";

const file = new File(["x"], "happy-new-year.jpg", { type: "image/jpeg" });
const error = (name: string, message = "") => new DOMException(message, name);
afterEach(() => vi.unstubAllGlobals());

describe("telling phones apart", () => {
  it("knows iPhones, and iPads that call themselves Macs", () => {
    expect(isApple(IPHONE, 5)).toBe(true);
    expect(isApple(MAC, 5)).toBe(true);
    expect(isApple(MAC, 0)).toBe(false);
    expect(isApple(ANDROID, 5)).toBe(false);
    expect(isApple(WINDOWS, 10)).toBe(false);
  });
  it("knows browsers inside other apps", () => {
    expect([INSTAGRAM, FACEBOOK].map(isInApp)).toEqual([true, true]);
    expect([ANDROID, IPHONE, MAC, WINDOWS].map(isInApp)).toEqual([false, false, false, false]);
  });
  it.each([
    ["an Android phone", ANDROID, true, () => true, { apple: false, inApp: false, shares: true }],
    ["an iPhone", IPHONE, true, () => true, { apple: true, inApp: false, shares: true }],
    ["a computer that could share", WINDOWS, false, () => true, { apple: false, inApp: false, shares: false }],
    ["a phone that shares only words", ANDROID, true, () => false, { apple: false, inApp: false, shares: false }],
    ["a browser without sharing", INSTAGRAM, true, undefined, { apple: false, inApp: true, shares: false }],
    ["a browser that fails", ANDROID, true, () => { throw new Error("no"); }, { apple: false, inApp: false, shares: false }],
  ])("reads %s", (_, userAgent, coarse, canShare, expected) => {
    vi.stubGlobal("navigator", { userAgent, maxTouchPoints: coarse ? 5 : 0, canShare });
    vi.stubGlobal("matchMedia", () => ({ matches: coarse }));
    expect(readPhone()).toMatchObject(expected);
  });
  it("offers a video only where it can be made and can leave the phone", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const films = (userAgent: string, canShare: () => boolean) => {
      vi.stubGlobal("navigator", { userAgent, maxTouchPoints: 5, canShare });
      return readPhone().films;
    };
    expect(films(ANDROID, () => true)).toBe(false);
    vi.stubGlobal("VideoEncoder", class {});
    expect(films(ANDROID, () => true)).toBe(true);
    expect(films(ANDROID, () => false)).toBe(true);
    expect(films(INSTAGRAM, () => false)).toBe(false);
  });
});

describe("sharing", () => {
  it("sends the words with the file, except on Apple phones, where one of the two would be lost", () => {
    expect(shareData(file, "Hello", false)).toEqual({ files: [file], text: "Hello" });
    expect(shareData(file, "Hello", true)).toEqual({ files: [file] });
  });
  it("does not call a cancelled share an error, but notices when the share window broke", () => {
    expect(outcome(error("AbortError", "Share canceled"))).toBe("cancelled");
    expect(outcome(error("AbortError", "Abort due to cancellation of share."))).toBe("cancelled");
    expect(outcome(error("AbortError", "Share failed"))).toBe("failed");
    expect(outcome(error("AbortError", "Internal error: could not connect to Web Share interface."))).toBe("failed");
    expect(outcome(error("NotAllowedError"))).toBe("late");
    expect(outcome(error("InvalidStateError"))).toBe("failed");
    expect(outcome(new TypeError("no"))).toBe("failed");
    expect(outcome(undefined)).toBe("failed");
  });
  it("starts inside the tap, and never throws", async () => {
    const share = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { share });
    const sent = shareFile(file, "Hello", false);
    expect(share).toHaveBeenCalledWith({ files: [file], text: "Hello" });
    expect(await sent).toBe("sent");
    vi.stubGlobal("navigator", { share: () => Promise.reject(error("AbortError")) });
    expect(await shareFile(file, "", true)).toBe("cancelled");
    vi.stubGlobal("navigator", {});
    expect(await shareFile(file, "", true)).toBe("failed");
  });
});

describe("words", () => {
  it("puts no names and no private link on a Status", () => {
    expect(statusText("https://wish.box/card")).toBe("Happy New Year! Make your own card: https://wish.box/card");
  });
  const phone = (change: Partial<Phone>): Phone => ({ apple: false, inApp: false, shares: true, films: true, ...change });
  it("names the main button after what it does", () => {
    expect(mainLabel(phone({}), { spot: "status", video: false })).toBe("Put it on my Status");
    expect(mainLabel(phone({}), { spot: "status", video: false, app: "instagram" })).toBe("Post to Insta Story");
    expect(mainLabel(phone({}), { spot: "chat", video: true })).toBe("Send on WhatsApp");
    expect(mainLabel(phone({ shares: false }), { spot: "status", video: false })).toBe("Save the picture");
    expect(mainLabel(phone({ shares: false }), { spot: "status", video: false, app: "instagram" })).toBe("Save the picture");
    expect(mainLabel(phone({ shares: false }), { spot: "chat", video: true })).toBe("Save the video");
  });
  it("says what to do next, in plain words that fit two lines on the smallest phone", () => {
    const said: string[] = [];
    for (const apple of [true, false]) for (const inApp of [true, false]) for (const shares of [true, false]) for (const spot of ["status", "chat"] as const) for (const video of [true, false]) {
      const p = phone({ apple, inApp, shares });
      said.push(nextStep(p, { spot, video }), savedText(p, { spot, video }), waitText({ spot, video }));
      expect(nextStep(p, { spot, video }).includes("copied")).toBe(apple && shares);
      if (spot === "status") {
        const ig = { spot, video, app: "instagram" as const };
        said.push(nextStep(p, ig), savedText(p, ig), waitText(ig));
        expect(nextStep(p, ig).includes("Instagram")).toBe(true);
      }
    }
    expect(said.every((t) => t.length <= 90 && !/[!\u2013\u2014]| - /.test(t))).toBe(true);
    expect(waitText({ spot: "chat", video: true })).toBe("Please keep this open for a moment. Then send it in a chat on WhatsApp.");
    expect(waitText({ spot: "status", video: true, app: "instagram" })).toBe("Please keep this open for a moment. Then add it to your Instagram Story.");
    expect(nextStep(phone({}), { spot: "status", video: false })).toBe("Choose WhatsApp, then My status.");
    expect(nextStep(phone({}), { spot: "status", video: false, app: "instagram" })).toBe("Choose Instagram, then Stories. The link is copied for a link sticker.");
    expect(nextStep(phone({ shares: false }), { spot: "status", video: false })).toBe("Then add it to your Status in WhatsApp.");
    expect(nextStep(phone({ shares: false }), { spot: "status", video: false, app: "instagram" })).toBe("Then add it to your Instagram Story.");
    expect(nextStep(phone({ shares: false, inApp: true }), { spot: "status", video: false })).toMatch(/^Press and hold the picture/);
  });
});

/** Just enough of a page for saving and copying. */
function page(copies: boolean) {
  const made: Record<string, unknown>[] = [];
  vi.stubGlobal("document", {
    createElement: (tag: string) => {
      const element = { tag, style: {}, select: vi.fn(), remove: vi.fn(), click: vi.fn() };
      made.push(element);
      return element;
    },
    execCommand: vi.fn(() => copies),
  });
  return made;
}
describe("copying and saving", () => {
  it("copies in the modern way when it can", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    expect(await copyText("link", {} as HTMLElement)).toBe(true);
    expect(writeText).toHaveBeenCalledWith("link");
  });
  it.each([
    ["blocked", { clipboard: { writeText: () => Promise.reject(error("NotAllowedError")) } }, true],
    ["missing", {}, true],
    ["missing, and the old way fails too", {}, false],
  ])("falls back to a selected field when the clipboard is %s", async (_, navigator, works) => {
    vi.stubGlobal("navigator", navigator);
    const made = page(works);
    const button = { after: vi.fn(), focus: vi.fn() };
    expect(await copyText("link", button as unknown as HTMLElement)).toBe(works);
    expect(button.after).toHaveBeenCalledWith(made[0]);
    expect(made[0]).toMatchObject({ value: "link", readOnly: true });
    expect(made[0].select).toHaveBeenCalled();
    expect(made[0].remove).toHaveBeenCalled();
    expect(button.focus).toHaveBeenCalled();
  });
  it("saves under the file's own name and lets go of it afterwards", () => {
    vi.useFakeTimers();
    const revoke = vi.spyOn(URL, "revokeObjectURL");
    const made = page(true);
    saveFile(file);
    expect(made[0]).toMatchObject({ tag: "a", download: "happy-new-year.jpg", href: expect.stringMatching(/^blob:/) });
    expect(made[0].click).toHaveBeenCalled();
    expect(revoke).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(revoke).toHaveBeenCalledWith(made[0].href);
    vi.useRealTimers();
  });
});
