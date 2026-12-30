/** Handing a picture or a video from this phone to WhatsApp. Nothing in here throws. */

export type Phone = {
  /** An iPhone or iPad. When a file is shared together with words, one of the two gets lost there (WebKit bug 251500). */
  apple: boolean;
  /** A browser inside another app, such as Instagram, where a download often does nothing. */
  inApp: boolean;
  /** Files can be handed to WhatsApp. */
  shares: boolean;
  /** A video might be made here, and there is a way to get it out. */
  films: boolean;
};
/** Where the picture goes, and whether it is a video. */
export type Choice = { spot: "status" | "chat"; video: boolean; app?: "whatsapp" | "instagram" };

const IOS = /iPhone|iPad|iPod/;
/** iPads call themselves Macs, but no Mac has a touch screen. */
export const isApple = (agent: string, touchPoints: number) => IOS.test(agent) || (agent.includes("Macintosh") && touchPoints > 1);
export const isInApp = (agent: string) => /; wv\)|FBA[NV]|FB_IAB|Instagram|Snapchat|\bLine\//.test(agent) || (IOS.test(agent) && !agent.includes("Safari/"));

export function readPhone(): Phone {
  const { userAgent, maxTouchPoints } = navigator;
  let shares = false;
  try {
    // Computers may offer sharing too, but WhatsApp is seldom in their list. There, saving the picture is the sure way.
    shares = matchMedia("(any-pointer: coarse)").matches && navigator.canShare({ files: [new File(["x"], "wish.jpg", { type: "image/jpeg" })] });
  } catch {
    // Not offered here.
  }
  const inApp = isInApp(userAgent);
  return { apple: isApple(userAgent, maxTouchPoints), inApp, shares, films: "VideoEncoder" in globalThis && (shares || !inApp) };
}

/* The words around the main button. */
const thing = (video: boolean) => (video ? "video" : "picture");
const isInsta = ({ spot, app }: Choice) => spot === "status" && app === "instagram";
export const mainLabel = ({ shares }: Phone, choice: Choice) => {
  const { spot, video } = choice;
  if (!shares) return `Save the ${thing(video)}`;
  if (isInsta(choice)) return "Post to Insta Story";
  return spot === "status" ? "Put it on my Status" : "Send on WhatsApp";
};
const later = (choice: Choice) => {
  if (isInsta(choice)) return "add it to your Instagram Story.";
  return choice.spot === "status" ? "add it to your Status in WhatsApp." : "send it in a chat on WhatsApp.";
};
/** What to do after tapping the main button. */
export function nextStep({ shares, apple, inApp }: Phone, choice: Choice) {
  const { spot, video } = choice;
  if (!shares) return inApp && !video ? `Press and hold the picture to save it. Then ${later(choice)}` : `Then ${later(choice)}`;
  if (isInsta(choice)) return "Choose Instagram, then Stories. The link is copied for a link sticker.";
  const steps = `Choose WhatsApp, then ${spot === "chat" ? "the person" : apple ? "My Status" : "My status"}.`;
  return apple ? `${steps} The link is copied, ready to paste.` : steps;
}
/** While a video is being made. */
export const waitText = (choice: Choice) => `Please keep this open for a moment. Then ${later(choice)}`;
export function savedText({ inApp }: Phone, choice: Choice) {
  return inApp ? `If it was not saved, press and hold the ${thing(choice.video)}.` : `Saved. Now ${later(choice)}`;
}

/** How sharing ended. "late" means that the browser wants a fresh tap. */
export type Outcome = "sent" | "cancelled" | "late" | "failed";
export function outcome(error: unknown): Outcome {
  const { name, message } = (error ?? {}) as Partial<DOMException>;
  if (name === "NotAllowedError") return "late";
  // Chrome also says "aborted" when its own share window breaks down.
  return name === "AbortError" && !/fail|internal/i.test(message ?? "") ? "cancelled" : "failed";
}
export const shareData = (file: File, caption: string, apple: boolean): ShareData => (apple ? { files: [file] } : { files: [file], text: caption });
/** Call this straight from a tap, without waiting for anything first. */
export async function shareFile(file: File, caption: string, apple: boolean): Promise<Outcome> {
  try {
    await navigator.share(shareData(file, caption, apple));
    return "sent";
  } catch (error) {
    return outcome(error);
  }
}

export function saveFile(file: File) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  // Some phones ask first, and read the file only after the answer.
  setTimeout(() => URL.revokeObjectURL(link.href), 40_000);
}

/** `near` is the button that was tapped. While a window is open, only things inside it can be selected. */
export async function copyText(text: string, near: HTMLElement): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.createElement("textarea");
    field.value = text;
    field.readOnly = true;
    field.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
    near.after(field);
    field.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      field.remove();
      near.focus();
    }
  }
}
