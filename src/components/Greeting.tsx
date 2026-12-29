"use client";

import { useState, useSyncExternalStore } from "react";

const GREETINGS = [
  ["hi", "नया साल मुबारक"],
  ["en", "Happy New Year"],
  ["ta", "இனிய புத்தாண்டு"],
  ["bn", "শুভ নববর্ষ"],
  ["pa", "ਨਵਾਂ ਸਾਲ ਮੁਬਾਰਕ"],
  ["gu", "નવું વર્ષ મુબારક"],
  ["te", "నూతన సంవత్సర శుభాకాంక్షలు"],
  ["mr", "नवीन वर्षाच्या शुभेच्छा"],
  ["ur", "نیا سال مبارک"],
  ["es", "Feliz Año Nuevo"],
  ["fr", "Bonne année"],
  ["ja", "あけましておめでとう"],
];
const never = () => () => {};
let chosen: string[] | undefined;
const choose = () => (chosen ??= GREETINGS[Math.floor(Math.random() * GREETINGS.length)]);

/** A greeting in a different language on each visit. */
export function Greeting() {
  const g = useSyncExternalStore(never, choose, () => null);
  return (
    <p className="mb-3 min-h-9 text-2xl text-gold" lang={g?.[0]} dir={g?.[0] === "ur" ? "rtl" : undefined}>
      {g?.[1]}
    </p>
  );
}

const FORTUNES = [
  "An old friend will call at exactly the right moment.",
  "Something you nearly gave up on will finally work.",
  "You will laugh until your stomach hurts, more than once.",
  "A small habit will quietly change your whole year.",
  "Good food and better company are heading your way.",
  "You will find money in a pocket you forgot about.",
  "A trip you did not plan will become your favourite memory.",
  "Someone is proud of you. This year they will say it.",
  "Your next good idea will arrive in the shower.",
  "A door you thought was closed was only stuck.",
  "You will be braver than you expect, and it will suit you.",
  "The best photo of you has not been taken yet.",
];

export function Fortune() {
  const [n, setN] = useState<number | null>(null);
  const crack = () => {
    const other = FORTUNES.map((_, i) => i).filter((i) => i !== n);
    setN(other[Math.floor(Math.random() * other.length)]);
  };
  return (
    <div className="text-center">
      <button type="button" className="fortune mx-auto" data-open={n !== null} onClick={crack} aria-label={n === null ? "Crack the fortune cookie" : "Crack another fortune cookie"}>
        <svg viewBox="0 0 160 110" className="w-44 overflow-visible" aria-hidden="true">
          <g className="cookie-left">
            <path d="M80 22C44 8 12 32 12 62c0 22 18 34 34 28 14-5 20-18 34-24l-7-14 9-11-8-9Z" fill="url(#a-ball)" />
            <path d="M24 60c2-18 18-30 38-28" stroke="#fff3c4" strokeWidth="4" strokeLinecap="round" fill="none" opacity=".7" />
          </g>
          <g className="cookie-right">
            <path d="M80 22c36-14 68 10 68 40 0 22-18 34-34 28-14-5-20-18-34-24l-7-14 9-11-8-9Z" fill="url(#a-ball)" />
            <path d="M96 88c14 4 34-2 40-20" stroke="#8a4006" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".35" />
          </g>
        </svg>
      </button>
      <div className="mx-auto mt-4 min-h-24 max-w-sm" aria-live="polite">
        {n === null ? (
          <p className="text-mist">Tap the cookie to crack it.</p>
        ) : (
          <p key={n} className="fortune-slip font-hand">{FORTUNES[n]}</p>
        )}
      </div>
    </div>
  );
}
