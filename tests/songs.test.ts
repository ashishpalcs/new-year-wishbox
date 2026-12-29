import { expect, it } from "vitest";
import { dealSong } from "@/lib/music";
import { chord, midi, parseNotes, SONGS } from "@/lib/songs";

it.each(SONGS)("$title fills every bar with real notes", (song) => {
  song.bars.forEach((bar, i) => {
    const [name, ...notes] = bar.split(" ");
    expect(chord(name).every(Number.isFinite)).toBe(true);
    const parsed = parseNotes(notes.join(" "));
    expect(parsed.every((n) => n.midi >= midi("G4") && n.midi <= midi("E6"))).toBe(true);
    // A song that starts early gives that beat back in its last bar.
    const short = song.pickup && i === song.bars.length - 1 ? 1 : 0;
    expect(parsed.reduce((sum, n) => sum + n.beats, 0)).toBe(song.beats - short);
  });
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
