import type { Piece } from "./card";
import type { Mood, PosterSource, Shape } from "./types";
import type { Ctx } from "./paint";
import type { Face } from "./words";

/**
 * One part of a picture, from back to front. The finished picture has every part
 * at p = 1 and rest = 0; a video is the way there. `p` runs from 0 to 1 while the
 * part arrives (between `at`, in seconds). `rest` is how many seconds are left
 * until everything stands still, as a negative number, for things that drift.
 */
export type Part = { at?: [from: number, to: number]; draw: (g: Ctx, p: number, rest: number) => void };
export type Area = { x: number; y: number; w: number; h: number };

/** What a mood has to know to set its scene. Lengths are in page units: every page is 1080 wide, a link picture 1200. */
export type Stage = Area & {
  shape: Shape;
  kind: PosterSource["kind"];
  /** Where the box stands on the ground. Null when a card is shown, which floats. */
  floor: number | null;
  /** The box or the card. The light comes from here. */
  hero: Area;
  /** Places with words, which the scenery leaves quiet. */
  calm: Area[];
  lanterns: number;
  open: boolean;
  year: number;
  /** Paints a part once and keeps it when it is needed for many frames. */
  keep: (paint: (g: Ctx) => void, area?: Area) => (g: Ctx) => void;
};

export type Ink = string | ((g: Ctx, area: Area, lines: number) => CanvasGradient);
/** How a mood writes: the lettering of its headings, and its inks. */
export type Lettering = { face: Face; title: Ink; call: Ink; text: string; soft: string; shadow: string | null; /** Dims the scenery behind words, where it is busy. */ hush?: string; /** A thick outline around headings, as on painted signs. */ edge?: string };

export type MoodSet = {
  /** The heading stands under the box instead of over it. */
  below?: boolean;
  /** Room for what the box stands on, under its front corner, measured on the grid of BoxArt. */
  stand?: number;
  /** A polished floor shows the box a second time. */
  mirror?: boolean;
  /** Where words may stand, if the ornaments of this mood need more room at the top or the foot. */
  safe?: Partial<Record<Shape, { top: number; bottom: number }>>;
  /** How wide a heading may be, if the scenery leaves less room than the page. */
  wide?: number;
  /** The colour of the shadow under the box. */
  shadow: string;
  lettering: (stage: Pick<Stage, "kind" | "shape">) => Lettering;
  behind: (stage: Stage) => Part[];
  before: (stage: Stage) => Part[];
};

/** A piece in its place on the page. */
export type Laid = { piece: Piece; x: number; y: number; turn: number };
/** What a video does with the things in a picture before they come to rest. Only the video brings one along. */
export type Film = {
  /** The box shakes and shines. `still` paints it, standing at x on the floor. */
  shake: (still: (g: Ctx) => void, x: number, floor: number, hero: Area) => Part;
  /** The closed card opens, and its pieces go to their places. The last piece is the letter. */
  open: (card: { closed: Piece; blank: Piece; paper: string; pieces: Laid[]; y: number }) => Part[];
  /** A card that stays closed. The first piece is its cover. */
  closed: (pieces: Laid[]) => Part[];
  /** Something that is laid on the card at the end. */
  drop: (piece: Piece, x: number, y: number, turn: number) => Part;
  finale: (stage: Stage, mood: Mood) => Part[];
  sparks: (stage: Stage, mood: Mood) => Part[];
};

export const touches = (a: Area, b: Area, gap = 0) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
