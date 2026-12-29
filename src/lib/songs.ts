/** Instruments that can carry a melody. */
export type Voice = "bell" | "box" | "marimba" | "harp" | "santoor" | "flute";

/**
 * Tunes written for this site, plus the traditional "Auld Lang Syne" and "Ode to Joy".
 * A bar is its chord, or two chords for its halves, and then the melody as pitch:beats. "-" is a rest.
 */
export type Song = {
  key: string;
  title: string;
  /** Beats in a bar, and beats in a minute. */
  beats: number;
  tempo: number;
  /** A note that comes before the first bar. */
  pickup?: string;
  /** Instruments that suit the melody, the best one first. */
  leads: Voice[];
  /** Patterns fill a bar evenly, and take turns when there are several. Digits are chord notes from low to high, x is the whole chord. */
  arp: string;
  /** r is the root of the chord, f its fifth. */
  bass: string;
  /** Letters are the drums of music.ts, capitals are louder. They wait until bar `enter` the first time round. */
  drums?: string[];
  enter?: number;
  /** What holds the chord underneath. */
  bed: "strings" | "tanpura" | "none";
  /** Evens out the loudness of the songs. */
  gain?: number;
  bars: string[];
};

export const SONGS: Song[] = [
  {
    key: "auld", title: "Auld Lang Syne", beats: 4, tempo: 96, pickup: "G4:1", leads: ["bell", "flute", "santoor", "harp"],
    arp: "01234321", bass: "r...f...", drums: ["..m...m."], enter: 8, bed: "strings", gain: 1.13,
    bars: [
      "C C5:1.5 C5:.5 C5:1 E5:1", "G D5:1.5 C5:.5 D5:1 E5:1", "C C5:1.5 C5:.5 E5:1 G5:1", "F A5:3 A5:1",
      "C G5:1.5 E5:.5 E5:1 C5:1", "Dm,G D5:1.5 C5:.5 D5:1 E5:1", "F,G C5:1.5 A4:.5 A4:1 G4:1", "C C5:3 A5:1",
      "C,Am G5:1.5 E5:.5 E5:1 C5:1", "G D5:1.5 C5:.5 D5:1 A5:1", "C,Am G5:1.5 E5:.5 E5:1 G5:1", "F A5:3 C6:1",
      "C,Am G5:1.5 E5:.5 E5:1 C5:1", "Dm,G D5:1.5 C5:.5 D5:1 E5:1", "F,G C5:1.5 A4:.5 A4:1 G4:1", "C C5:3",
    ],
  },
  {
    key: "bells", title: "Midnight Bells", beats: 3, tempo: 126, leads: ["bell", "box", "santoor"],
    arp: "..x.x.", bass: "r.....", drums: ["m....."], enter: 8, bed: "strings",
    bars: [
      "C E5:1 G5:1 C6:1", "G B5:2 G5:1", "Am A5:1 C6:1 E5:1", "F F5:2 A5:1", "C G5:1 E5:1 C5:1", "G D5:1 G5:1 B5:1", "F A5:1 G5:1 F5:1", "C E5:3",
      "Am C6:1 B5:1 A5:1", "Em G5:2 E5:1", "F F5:1 A5:1 C6:1", "G B5:2 D6:1", "C C6:1 G5:1 E5:1", "F A5:1 F5:1 A5:1", "G G5:1 F5:1 D5:1", "C C5:3",
    ],
  },
  {
    key: "diya", title: "Diya Glow", beats: 4, tempo: 98, leads: ["santoor", "flute", "box"],
    arp: "0.2.3.2.", bass: "r.....f.", drums: ["Dgnrnrdn"], enter: 4, bed: "tanpura", gain: 1.13,
    bars: [
      "C C5:1 D5:1 E5:1 G5:1", "Am A5:1.5 G5:.5 E5:2", "C,F G5:1 A5:1 C6:1 A5:1", "C G5:3 E5:1", "G D5:1 E5:1 G5:1 E5:1", "Am D5:1.5 C5:.5 A4:2", "F,G C5:1 D5:1 E5:1 D5:1", "C C5:4",
      "C E5:.5 G5:.5 A5:1 C6:2", "Am D6:.5 C6:.5 A5:1 G5:2", "C E5:.5 G5:.5 A5:1 G5:1 E5:1", "G D5:3 E5:1", "C G5:1 E5:1 D5:1 C5:1", "Am A4:1 C5:1 E5:2", "G D5:1 E5:.5 D5:.5 G4:2", "C C5:4",
    ],
  },
  {
    key: "sky", title: "Golden Sky", beats: 4, tempo: 116, leads: ["harp", "marimba", "bell"],
    arp: "03230323", bass: "r..rr.r.", drums: ["K..KK...", "..C...C.", "sSsSsSsS"], enter: 4, bed: "strings", gain: 0.94,
    bars: [
      "F A5:1 C6:1 A5:1 F5:1", "G G5:1.5 A5:.5 B5:1 D6:1", "Em B5:1 G5:1 E5:2", "Am C6:1 B5:1 A5:2", "F F5:1 A5:1 C6:1 A5:1", "G B5:1 A5:1 G5:1 D5:1", "C E5:1 G5:1 C6:2", "C C6:4",
      "Am E5:.5 A5:.5 C6:1 B5:.5 A5:.5 E5:1", "F F5:.5 A5:.5 C6:1 A5:2", "C G5:.5 C6:.5 E6:1 D6:.5 C6:.5 G5:1", "G B5:1 D6:1 B5:2", "F C6:1 A5:1 F5:1 A5:1", "G B5:1 G5:1 D5:1 G5:1", "C E5:1 D5:1 C5:2", "C C5:4",
    ],
  },
  {
    key: "sunrise", title: "First Sunrise", beats: 3, tempo: 96, leads: ["flute", "harp", "box"],
    arp: "012321", bass: "r.....", drums: ["..s.s."], enter: 8, bed: "strings", gain: 1.1,
    bars: [
      "C G4:1 C5:1 E5:1", "Am E5:2 C5:1", "F F5:1 A5:1 F5:1", "G D5:3", "C E5:1 G5:1 E5:1", "Am C5:2 A4:1", "G B4:1 D5:1 G5:1", "C C5:3",
      "F A5:2 F5:1", "C G5:2 E5:1", "Am E5:1 A5:1 C6:1", "G B5:3", "F C6:1 A5:1 F5:1", "C G5:1 E5:1 C5:1", "G D5:1 B4:1 D5:1", "C C5:3",
    ],
  },
  {
    key: "parade", title: "Street Parade", beats: 4, tempo: 138, leads: ["marimba", "bell", "santoor"],
    arp: "..x...x.", bass: "r...f...", drums: ["K...K...", "..X...X. ..X...X. ..X...X. ..X.xxXx", "m.m.m.m."], bed: "none", gain: 0.82,
    bars: [
      "C C5:.5 C5:.5 E5:.5 G5:.5 A5:1 G5:1", "F F5:.5 A5:.5 C6:1 A5:.5 F5:.5 A5:1", "C G5:.5 E5:.5 G5:.5 E5:.5 C5:1 E5:1", "G D5:.5 E5:.5 D5:.5 B4:.5 G4:2",
      "C C5:.5 C5:.5 E5:.5 G5:.5 A5:1 G5:1", "F F5:.5 A5:.5 C6:1 D6:.5 C6:.5 A5:1", "G B5:.5 B5:.5 A5:.5 G5:.5 F5:.5 E5:.5 D5:1", "C C5:1 G5:1 C5:2",
      "Am A5:.5 A5:.5 C6:.5 A5:.5 E5:1 A5:1", "F A5:.5 G5:.5 F5:.5 A5:.5 C6:2", "C G5:.5 G5:.5 C6:.5 G5:.5 E5:1 G5:1", "G B5:.5 A5:.5 G5:.5 B5:.5 D6:2",
      "F C6:.5 A5:.5 F5:.5 A5:.5 C6:1 A5:1", "C G5:.5 E5:.5 C5:.5 E5:.5 G5:1 E5:1", "G D5:.5 E5:.5 F5:.5 G5:.5 A5:.5 B5:.5 G5:1", "C C6:1 G5:1 C6:2",
    ],
  },
  {
    key: "joy", title: "Ode to Joy", beats: 4, tempo: 116, leads: ["bell", "flute", "santoor"],
    arp: "0.2.3.2.", bass: "r...f...", drums: ["K...K...", "..C...C."], enter: 8, bed: "strings", gain: 1.05,
    bars: [
      "C E5:1 E5:1 F5:1 G5:1", "C,G G5:1 F5:1 E5:1 D5:1", "C C5:1 C5:1 D5:1 E5:1", "C,G E5:1.5 D5:.5 D5:2",
      "C E5:1 E5:1 F5:1 G5:1", "C,G G5:1 F5:1 E5:1 D5:1", "Am C5:1 C5:1 D5:1 E5:1", "G,C D5:1.5 C5:.5 C5:2",
      "G,C D5:1 D5:1 E5:1 C5:1", "G,C D5:1 E5:.5 F5:.5 E5:1 C5:1", "G,Em D5:1 E5:.5 F5:.5 E5:1 D5:1", "Am,G C5:1 D5:1 G4:2",
      "C E5:1 E5:1 F5:1 G5:1", "C,G G5:1 F5:1 E5:1 D5:1", "Am C5:1 C5:1 D5:1 E5:1", "G,C D5:1.5 C5:.5 C5:2",
    ],
  },
  {
    // Six quick beats to a bar, for dancing with sticks.
    key: "mela", title: "Mela Dance", beats: 6, tempo: 324, leads: ["santoor", "flute", "marimba"],
    arp: "..x..x", bass: "r..f..", drums: ["D.rg.n n.rg.n", "T..t.. T..t.t", "..m..m"], bed: "none", gain: 0.85,
    bars: [
      "C G5:1 G5:1 A5:1 G5:2 E5:1", "G F5:2 E5:1 D5:3", "Am E5:1 E5:1 F5:1 E5:2 C5:1", "G D5:3 G4:2 B4:1",
      "C G5:1 G5:1 A5:1 G5:2 E5:1", "F A5:2 C6:1 A5:3", "F,G A5:1 G5:1 F5:1 G5:1 F5:1 D5:1", "C C5:3 C5:2 G5:1",
      "F A5:1 A5:1 C6:1 A5:2 F5:1", "C G5:1 A5:1 G5:1 E5:3", "F A5:1 A5:1 C6:1 D6:2 C6:1", "G B5:3 G5:3",
      "Am C6:1 C6:1 D6:1 C6:2 A5:1", "C G5:1 A5:1 G5:1 E5:2 C5:1", "F,G F5:1 A5:1 F5:1 G5:1 F5:1 D5:1", "C C5:3 C5:3",
    ],
  },
  {
    key: "chandni", title: "Chandni Night", beats: 4, tempo: 76, leads: ["flute", "santoor", "box"],
    arp: "0.2.3.2.", bass: "r.....f.", drums: ["D...n.r. ..d.n..."], enter: 8, bed: "tanpura", gain: 1.2,
    bars: [
      "C G4:1 C5:1 D5:.5 E5:1.5", "Am D5:.5 C5:.5 A4:1 C5:2", "F C5:.5 D5:.5 F5:1 A5:2", "G G5:3 E5:.5 D5:.5",
      "C E5:1 G5:1 A5:.5 G5:1.5", "Am E5:.5 D5:.5 C5:1 E5:2", "Dm,G D5:1 F5:1 E5:.5 D5:1.5", "C C5:4",
      "F A5:1.5 G5:.5 A5:1 C6:1", "C G5:1 E5:1 G5:2", "Dm F5:1.5 E5:.5 D5:1 A5:1", "G G5:4",
      "Am C6:1.5 B5:.5 A5:1 E5:1", "F A5:1 F5:1 C5:2", "G D5:1 E5:.5 D5:.5 B4:1 D5:1", "C C5:4",
    ],
  },
];

const STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** MIDI number of a note such as C5. */
export const midi = (note: string) => STEP[note[0]] + 12 * (Number(note[1]) + 1);
/** The notes of a major or minor chord, from C3 upwards. */
export function chord(name: string) {
  const root = STEP[name[0]] + 48;
  return [root, root + (name.endsWith("m") ? 3 : 4), root + 7];
}
/** A rest has the pitch 0. */
export const parseNotes = (text: string) =>
  text.split(" ").map((n) => {
    const [pitch, beats] = n.split(":");
    return { midi: pitch === "-" ? 0 : midi(pitch), beats: Number(beats) };
  });
export function parseBar(bar: string) {
  const space = bar.indexOf(" ");
  return { chords: bar.slice(0, space).split(",").map(chord), notes: parseNotes(bar.slice(space + 1)) };
}

/* ---------- Tunes of your own: sixteen short steps, 0 to 7 for a note and "." for a rest ---------- */

/** Five notes to the octave, so that any order of them sounds good. */
export const SCALE = ["C5", "D5", "E5", "G5", "A5", "C6", "D6", "E6"];
export const STEPS = 16;
const OWN = /^own:(?=.*\d)[0-7.]{16}$/;
export const isOwnTune = (key: string) => OWN.test(key);

/** The chord that suits four steps, leaning towards `usual` and away from repeating `last`. */
function suit(steps: string, usual: string, last?: string) {
  let best = usual;
  let most = -Infinity;
  for (const name of ["C", "Am", "F", "G", "Em", "Dm"]) {
    const tones = chord(name).map((n) => n % 12);
    let score = (name === usual ? 1.5 : 0) - (name === last ? 1.5 : 0);
    [...steps].forEach((s, i) => {
      if (s === ".") return;
      const pitch = midi(SCALE[Number(s)]) % 12;
      const weight = i % 2 ? 0.7 : 1.2;
      // A half step beside a chord note rubs, a chord note rests.
      if (tones.includes(pitch)) score += weight;
      else if (tones.some((t) => [1, 11].includes((t - pitch + 12) % 12))) score -= 1.4 * weight;
    });
    if (score > most) [best, most] = [name, score];
  }
  return best;
}

/** Fills the gap after a note with a step on the way to the next one. */
const decorate = (steps: string) =>
  steps.replace(/([0-7])\.(?=\.*([0-7])?)/g, (_, note: string, next: string | undefined) => note + (next && next !== note ? Number(note) + Math.sign(Number(next) - Number(note)) : "."));

function write(steps: string) {
  const runs = steps.match(/[0-7]\.*|^\.+/g) ?? [];
  return runs.map((run) => `${run[0] === "." ? "-" : SCALE[Number(run[0])]}:${run.length / 2}`).join(" ");
}

/** Turns sixteen steps into a finished song: the tune, the tune again with other chords and small steps between, and an ending. */
function ownSong(key: string): Song {
  const steps = key.slice(4);
  let last: string | undefined;
  const line = (tune: string, usual: string[]) =>
    [0, 8].map((from, half) => {
      const chords = [0, 4].map((at, i) => (last = suit(tune.slice(from + at, from + at + 4), usual[half * 2 + i], last)));
      return `${chords.join()} ${write(tune.slice(from, from + 8))}`;
    });
  const home = Number(steps.match(/\d(?=\.*$)/)![0]) > 2 ? "C6:4" : "C5:4";
  return {
    key, title: "Handmade Tune", beats: 4, tempo: 104, leads: ["box"],
    arp: "0.2.3.2.", bass: "r...r...", drums: ["..s...s."], enter: 2, bed: "strings", gain: 0.93,
    bars: [...line(steps, ["C", "Am", "F", "G"]), ...line(decorate(steps), ["Am", "F", "C", "G"]), `C ${home}`],
  };
}

export const songByKey = (key: string): Song | null => SONGS.find((s) => s.key === key) ?? (isOwnTune(key) ? ownSong(key) : null);
/** Guards the database, so it is strict. */
export const isSongKey = (key: string) => key === "none" || SONGS.some((s) => s.key === key) || isOwnTune(key);

/* ---------- The band ---------- */

/** One sound: what plays it, how high, when and how long in beats, and how loud from 0 to 1. */
export type Note = { by: string; midi: number; at: number; long: number; loud: number };

/** The notes of a chord from `low` upwards. The closest position is always used, so chords flow into each other. */
function ladder(tones: number[], low: number) {
  const first = tones.map((n) => low + ((((n - low) % 12) + 12) % 12)).sort((a, b) => a - b);
  return [...first, ...first.map((n) => n + 12), ...first.map((n) => n + 24)];
}

/** Everything that sounds in bar `index`. `pass` counts how often the song has been round. Bar -1 holds only the first note. */
export function arrange(song: Song, lead: Voice, index: number, pass: number): Note[] {
  const { beats, bars, pickup } = song;
  const out: Note[] = [];
  const play = (by: string, midi: number, at: number, long: number, loud: number) => out.push({ by, midi, at, long, loud });
  if (index < 0) {
    for (const n of parseNotes(pickup!)) play(lead, n.midi, 0, n.beats, 0.7);
    return out;
  }
  const { chords, notes } = parseBar(bars[index]);
  const chordAt = (beat: number) => chords[Math.min(chords.length - 1, Math.floor((beat / beats) * chords.length))];
  const full = pass > 0 || index >= bars.length / 2;

  let at = 0;
  const tune = pickup && index === bars.length - 1 ? [...notes, ...parseNotes(pickup)] : notes;
  for (const n of tune) {
    if (n.midi) {
      const strong = at === 0 ? 0.1 : at === beats / 2 ? 0.05 : at % 1 ? -0.07 : 0;
      // Phrases of four bars swell and settle, and high notes sing a little more.
      const phrase = 0.1 * Math.sin((Math.PI * ((index % 4) + at / beats)) / 4);
      play(lead, n.midi, at, n.beats, 0.72 + strong + phrase + (n.midi - 76) / 120);
      const under = ladder(chordAt(at), 55).filter((t) => t <= n.midi - 3);
      if (full && n.beats * 4 >= beats) play("second", under.at(-1)!, at, n.beats, 0.36);
      // On a santoor a long note is rolled. Elsewhere it leaves room for a small answer.
      if (lead === "santoor" && n.beats * 60 >= song.tempo) play("roll", n.midi, at + 0.5, n.beats - 0.5, 0.5);
      else if (n.beats * 2 >= beats) {
        const gap = beats === 6 ? 1 : 0.5;
        const from = at + (n.beats >= 3 ? 1 : gap);
        const run = ladder(chordAt(from), 55).filter((t) => t > n.midi - 8 && t < 90);
        run.forEach((t, i) => from + i * gap < at + n.beats - 0.01 && play("answer", t, from + i * gap, 1.5, 0.2 + 0.05 * Math.min(i, 3)));
      }
    }
    at += n.beats;
  }

  const each = (pattern: string, hit: (letter: string, at: number) => void) => {
    const turns = pattern.split(" ");
    const turn = turns[index % turns.length];
    [...turn].forEach((letter, i) => letter !== "." && hit(letter, (i * beats) / turn.length));
  };
  each(song.arp, (letter, at) => {
    const steps = ladder(chordAt(at), 57);
    const part = beats / chords.length;
    // Strings are damped when the chord changes, so that chords do not blur.
    if (letter === "x") for (const t of steps.slice(1, 4)) play("chord", t, at, beats === 6 ? 0.8 : 0.5, 0.3);
    else play("arp", steps[Number(letter)], at, part - (at % part), at ? 0.34 : 0.42);
  });
  each(song.bass, (letter, at) => {
    const [root, , fifth] = chordAt(at);
    const low = letter === "r" ? root : fifth;
    play("bass", low > 52 ? low - 12 : low, at, beats / 2, at === 0 ? 0.7 : 0.55);
  });
  if (pass > 0 || index >= (song.enter ?? 0))
    for (const pattern of song.drums ?? []) each(pattern, (letter, at) => play(letter.toLowerCase(), 60, at, 0, letter === letter.toUpperCase() ? 0.8 : 0.5));
  if (song.bed === "strings")
    chords.forEach((tones, i) => {
      for (const t of ladder(tones, 57).slice(0, 3)) play("strings", t, (i * beats) / chords.length, beats / chords.length, full ? 0.5 : 0.38);
    });
  if (song.bed === "tanpura") play("tanpura", 60, 0, beats, 0.5);
  return out;
}
