import { expect, it } from "vitest";
import { dealSong } from "@/lib/music";
import { arrange, isSongKey, midi, parseBar, parseNotes, SCALE, songByKey, SONGS, STEPS, type Song } from "@/lib/songs";

function check(song: Song) {
  if (song.pickup) expect(parseNotes(song.pickup).reduce((sum, n) => sum + n.beats, 0)).toBe(1);
  song.bars.forEach((bar, i) => {
    const { chords, notes } = parseBar(bar);
    expect(chords.flat().every(Number.isFinite)).toBe(true);
    expect(notes.every((n) => !n.midi || (n.midi >= midi("G4") && n.midi <= midi("E6")))).toBe(true);
    // A song that starts early gives that beat back in its last bar.
    const short = song.pickup && i === song.bars.length - 1 ? 1 : 0;
    expect(notes.reduce((sum, n) => sum + n.beats, 0)).toBe(song.beats - short);
  });
  // What the band plays is always real and inside its bar.
  for (const lead of song.leads)
    for (const pass of [0, 1])
      for (let i = song.pickup ? -1 : 0; i < song.bars.length; i++)
        for (const n of arrange(song, lead, i, pass)) {
          expect([n.midi, n.at, n.long, n.loud].every(Number.isFinite), `${song.key} bar ${i} ${n.by}`).toBe(true);
          expect(n.at >= 0 && n.at < song.beats && n.loud > 0 && n.loud <= 1.05 && n.midi >= 36 && n.midi <= 96).toBe(true);
        }
}

it.each(SONGS)("$title fills every bar with real notes", check);

it("keeps the songs that sent cards ask for", () => {
  expect(SONGS.map((s) => s.key)).toEqual(["auld", "bells", "diya", "sky", "sunrise", "parade", "joy", "mela", "chandni"]);
});

it("makes a finished song of any tune of your own", () => {
  const letters = "01234567..";
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tunes = ["7...............", "...............0", "0000000000000000", "0246753102467531", ".1.2.3.4.5.6.7.0"];
  for (let i = 0; i < 200; i++) tunes.push(Array.from({ length: STEPS - 1 }, () => letters[Math.floor(random() * letters.length)]).join("") + "3");
  for (const tune of tunes) {
    const song = songByKey(`own:${tune}`)!;
    check(song);
    // The tune itself comes first, just as it was made.
    let at = 0;
    const heard = Array<string>(STEPS).fill(".");
    for (const n of song.bars.slice(0, 2).flatMap((bar) => parseBar(bar).notes)) {
      if (n.midi) heard[at * 2] = String(SCALE.findIndex((s) => midi(s) === n.midi));
      at += n.beats;
    }
    expect(heard.join("")).toBe(tune);
  }
});

it("accepts only keys it can play, because they are stored", () => {
  for (const key of ["none", "auld", "chandni", "own:0.2.4.7.4.2.0...", "own:7777777777777777"]) expect(isSongKey(key), key).toBe(true);
  const odd = ["", "None", "auld ", "Auld", "next", "own:", "own:................", "own:0.2.4.7", "own:0.2.4.7.4.2.0....", "own:8.2.4.7.4.2.0...", "own:0.2.4.7.4.2.0...\n", " own:0.2.4.7.4.2.0...", "OWN:0.2.4.7.4.2.0...", "own:0,2,4,7,4,2,0,,,", "constructor", "__proto__"];
  for (const key of odd) {
    expect(isSongKey(key), JSON.stringify(key)).toBe(false);
    expect(songByKey(key)).toBe(null);
  }
  expect(songByKey("none")).toBe(null);
});

it("plays every song once before repeating, and never the same one twice in a row", () => {
  let played: number[] = [];
  const order: number[] = [];
  for (let i = 0; i < 60; i++) {
    const deal = dealSong(played, SONGS.length);
    played = deal.played;
    order.push(deal.next);
  }
  expect(new Set(order.slice(0, SONGS.length)).size).toBe(SONGS.length);
  expect(order.some((s, i) => s === order[i - 1])).toBe(false);
});
