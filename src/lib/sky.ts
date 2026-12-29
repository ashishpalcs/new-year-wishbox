/** Something that can show fireworks. The Fireworks canvas adds itself here while it is on the page. */
export type Sky = {
  seen: () => boolean;
  rocket: () => void;
  /** `place` is where the year is written, in window pixels. */
  show: (year: number, place?: DOMRect) => void;
  lantern: () => void;
};
const skies: Sky[] = [];
/** The newest one on screen, so that a show over the page comes before the scene behind it. */
const top = () => skies.findLast((s) => s.seen());

export const sky = {
  add(s: Sky) {
    skies.push(s);
    return () => void skies.splice(skies.indexOf(s), 1);
  },
  /** One rocket. */
  rocket: () => top()?.rocket(),
  /** About ten seconds: the year written in sparks, then a full display. */
  show: (year: number, place?: DOMRect) => top()?.show(year, place),
  /** One bright lantern rises from the box. */
  lantern: () => top()?.lantern(),
};

/** The figures 0 to 9, each drawn in one stroke on a 56 by 90 grid. */
export const FIGURES = [
  "M28 5C11 5 5 24 5 45S11 85 28 85 51 66 51 45 45 5 28 5Z",
  "M13 23 32 6V85",
  "M7 27C7 13 16 5 28 5S49 13 49 26C49 46 21 58 6 84H51",
  "M8 19C12 9 19 5 28 5 40 5 48 13 48 24S40 42 26 42C42 42 51 51 51 64S41 85 27 85C16 85 9 80 5 70",
  "M39 85V6L5 60H52",
  "M46 6H15L10 43C15 37 21 35 28 35 42 35 51 45 51 60S41 85 27 85C17 85 10 81 6 73",
  "M44 8C22 10 6 30 6 57 6 75 15 85 28 85S50 75 50 61 41 38 28 38C18 38 9 45 6 57",
  "M6 6H50C36 30 24 55 21 85",
  "M28 42C16 42 9 34 9 24S17 5 28 5 47 14 47 24 40 42 28 42 5 51 5 64 15 85 28 85 51 77 51 64 40 42 28 42Z",
  "M12 82C34 80 50 60 50 33 50 15 41 5 28 5S6 15 6 29 15 52 28 52C38 52 47 45 50 33",
];
/** From the left side of one figure to the next. */
export const FIGURE_STEP = 66;
