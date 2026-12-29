"use client";

import { useSyncExternalStore } from "react";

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
