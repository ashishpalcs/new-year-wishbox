/**
 * Tunes written for this site, plus the traditional "Auld Lang Syne".
 * Each bar is a chord followed by notes, written as pitch:beats.
 */
export type Song = { key: string; title: string; beats: number; tempo: number; pickup?: string; drums?: boolean; bars: string[] };

export const SONGS: Song[] = [
  {
    key: "auld", title: "Auld Lang Syne", beats: 4, tempo: 100, pickup: "G4:1",
    bars: [
      "C C5:1.5 C5:.5 C5:1 E5:1", "G D5:1.5 C5:.5 D5:1 E5:1", "C C5:1.5 C5:.5 E5:1 G5:1", "F A5:3 A5:1",
      "C G5:1.5 E5:.5 E5:1 C5:1", "G D5:1.5 C5:.5 D5:1 E5:1", "F C5:1.5 A4:.5 A4:1 G4:1", "C C5:3 A5:1",
      "C G5:1.5 E5:.5 E5:1 C5:1", "G D5:1.5 C5:.5 D5:1 A5:1", "C G5:1.5 E5:.5 E5:1 G5:1", "F A5:3 C6:1",
      "C G5:1.5 E5:.5 E5:1 C5:1", "G D5:1.5 C5:.5 D5:1 E5:1", "F C5:1.5 A4:.5 A4:1 G4:1", "C C5:3",
    ],
  },
  {
    key: "bells", title: "Midnight Bells", beats: 3, tempo: 126,
    bars: [
      "C E5:1 G5:1 C6:1", "G B5:2 G5:1", "Am A5:1 C6:1 E5:1", "F F5:2 A5:1", "C G5:1 E5:1 C5:1", "G D5:1 G5:1 B5:1", "F A5:1 G5:1 F5:1", "C E5:3",
      "Am C6:1 B5:1 A5:1", "Em G5:2 E5:1", "F F5:1 A5:1 C6:1", "G B5:2 D6:1", "C C6:1 G5:1 E5:1", "F A5:1 F5:1 A5:1", "G G5:1 F5:1 D5:1", "C C5:3",
    ],
  },
  {
    key: "diya", title: "Diya Glow", beats: 4, tempo: 98,
    bars: [
      "C C5:1 D5:1 E5:1 G5:1", "Am A5:1.5 G5:.5 E5:2", "C G5:1 A5:1 C6:1 A5:1", "C G5:3 E5:1", "G D5:1 E5:1 G5:1 E5:1", "Am D5:1.5 C5:.5 A4:2", "G C5:1 D5:1 E5:1 D5:1", "C C5:4",
      "C E5:.5 G5:.5 A5:1 C6:2", "Am D6:.5 C6:.5 A5:1 G5:2", "C E5:.5 G5:.5 A5:1 G5:1 E5:1", "G D5:3 E5:1", "C G5:1 E5:1 D5:1 C5:1", "Am A4:1 C5:1 E5:2", "G D5:1 E5:.5 D5:.5 G4:2", "C C5:4",
    ],
  },
  {
    key: "sky", title: "Golden Sky", beats: 4, tempo: 116, drums: true,
    bars: [
      "F A5:1 C6:1 A5:1 F5:1", "G G5:1.5 A5:.5 B5:1 D6:1", "Em B5:1 G5:1 E5:2", "Am C6:1 B5:1 A5:2", "F F5:1 A5:1 C6:1 A5:1", "G B5:1 A5:1 G5:1 D5:1", "C E5:1 G5:1 C6:2", "C C6:4",
      "Am E5:.5 A5:.5 C6:1 B5:.5 A5:.5 E5:1", "F F5:.5 A5:.5 C6:1 A5:2", "C G5:.5 C6:.5 E6:1 D6:.5 C6:.5 G5:1", "G B5:1 D6:1 B5:2", "F C6:1 A5:1 F5:1 A5:1", "G B5:1 G5:1 D5:1 G5:1", "C E5:1 D5:1 C5:2", "C C5:4",
    ],
  },
  {
    key: "sunrise", title: "First Sunrise", beats: 3, tempo: 96,
    bars: [
      "C G4:1 C5:1 E5:1", "Am E5:2 C5:1", "F F5:1 A5:1 F5:1", "G D5:3", "C E5:1 G5:1 E5:1", "Am C5:2 A4:1", "G B4:1 D5:1 G5:1", "C C5:3",
      "F A5:2 F5:1", "C G5:2 E5:1", "Am E5:1 A5:1 C6:1", "G B5:3", "F C6:1 A5:1 F5:1", "C G5:1 E5:1 C5:1", "G D5:1 B4:1 D5:1", "C C5:3",
    ],
  },
  {
    key: "parade", title: "Street Parade", beats: 4, tempo: 138, drums: true,
    bars: [
      "C C5:.5 C5:.5 E5:.5 G5:.5 A5:1 G5:1", "F F5:.5 A5:.5 C6:1 A5:.5 F5:.5 A5:1", "C G5:.5 E5:.5 G5:.5 E5:.5 C5:1 E5:1", "G D5:.5 E5:.5 D5:.5 B4:.5 G4:2",
      "C C5:.5 C5:.5 E5:.5 G5:.5 A5:1 G5:1", "F F5:.5 A5:.5 C6:1 D6:.5 C6:.5 A5:1", "G B5:.5 B5:.5 A5:.5 G5:.5 F5:.5 E5:.5 D5:1", "C C5:1 G5:1 C5:2",
      "Am A5:.5 A5:.5 C6:.5 A5:.5 E5:1 A5:1", "F A5:.5 G5:.5 F5:.5 A5:.5 C6:2", "C G5:.5 G5:.5 C6:.5 G5:.5 E5:1 G5:1", "G B5:.5 A5:.5 G5:.5 B5:.5 D6:2",
      "F C6:.5 A5:.5 F5:.5 A5:.5 C6:1 A5:1", "C G5:.5 E5:.5 C5:.5 E5:.5 G5:1 E5:1", "G D5:.5 E5:.5 F5:.5 G5:.5 A5:.5 B5:.5 G5:1", "C C6:1 G5:1 C6:2",
    ],
  },
];

export const SONG_KEYS = ["none", ...SONGS.map((s) => s.key)];

const STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** MIDI number of a note such as C5. */
export const midi = (note: string) => STEP[note[0]] + 12 * (Number(note[1]) + 1);
/** The notes of a major or minor chord, from C3 upwards. */
export function chord(name: string) {
  const root = STEP[name[0]] + 48;
  return [root, root + (name.endsWith("m") ? 3 : 4), root + 7];
}
export const parseNotes = (text: string) =>
  text.split(" ").map((n) => {
    const [pitch, beats] = n.split(":");
    return { midi: midi(pitch), beats: Number(beats) };
  });
