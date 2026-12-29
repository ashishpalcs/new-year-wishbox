import type { Card, Look } from "../options";

/** What a picture or video for WhatsApp is about. */
export type PosterSource =
  /** An invitation to leave a wish in someone's box. */
  | { kind: "box"; look: Look; name: string; year: number; lights: number; open: boolean }
  /** A card with its wish. `to`, `promise` and `photo` may be empty. */
  | { kind: "card"; card: Card; to: string; message: string; from: string; year: number; promise?: string | null; photo?: string | Uint8Array<ArrayBuffer> | null }
  /** A thank-you to everyone who left a gift. */
  | { kind: "thanks"; look: Look; name: string; year: number; lights: number };

/** "status" is 1080 by 1920, for a WhatsApp Status. "chat" is 1080 by 1350, for a message. "link" is the preview above a link. */
export type Shape = "status" | "chat" | "link";
export const MOODS = { midnight: "Midnight", golden: "Golden", festive: "Festive", pearl: "Pearl" } as const;
export type Mood = keyof typeof MOODS;
export const MOOD_KEYS = Object.keys(MOODS) as [Mood, ...Mood[]];
export type PosterOptions = { shape: Shape; mood: Mood; showNames: boolean; showWish: boolean; showPhoto: boolean };
