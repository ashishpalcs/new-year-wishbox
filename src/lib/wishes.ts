import type { Card } from "./options";
import { READY } from "./ready-cards";

/** Ready-to-use wishes. {name} is the person who will read it, {year} is the new year. */
export const WISHES = {
  friend: {
    label: "Friend",
    en: [
      "{name}, thank you for every laugh this year. Same again in {year}, only louder.",
      "Here's to late talks, bad jokes and you picking up the phone every single time. Happy New Year!",
      "You made ordinary days fun this year. May {year} be just as good to you.",
      "If I could choose my people again, I would choose you first. Happy New Year, {name}!",
    ],
    hi: [
      "{name}, हर हँसी के लिए शुक्रिया। {year} में भी ये साथ यूँ ही बना रहे। नया साल मुबारक!",
      "चाय, गपशप और बेवजह की हँसी। {year} में भी यही सब चाहिए, और साथ में तुम चाहिए।",
      "दोस्ती पुरानी, साल नया, मस्ती वही। नए साल की ढेर सारी शुभकामनाएँ!",
    ],
  },
  family: {
    label: "Family",
    en: [
      "Everything good in me started at home. Wishing you health, rest and a house full of laughter in {year}.",
      "Thank you for every meal, every call and every prayer. Happy New Year with all my love.",
      "May {year} give you back all the care you have given us. I love you.",
    ],
    hi: [
      "आपका आशीर्वाद ही मेरी सबसे बड़ी पूँजी है। नया साल आपको अच्छी सेहत और ढेर सारी खुशियाँ दे।",
      "घर की रौनक आपसे है। नव वर्ष की हार्दिक शुभकामनाएँ।",
      "हर फ़ोन, हर दुआ और हर निवाले के लिए धन्यवाद। {year} आपके लिए सुकून भरा हो।",
    ],
  },
  love: {
    label: "My love",
    en: [
      "My favourite part of this year was you. My plan for {year} is also you.",
      "Another year, and you are still the first person I want to tell everything to.",
      "At midnight I will be thinking of you. At one minute past midnight too.",
    ],
    hi: [
      "इस साल की सबसे प्यारी बात तुम हो। {year} भी तुम्हारे नाम।",
      "नया साल, नई सुबह, और दिल में वही तुम।",
    ],
  },
  respect: {
    label: "Teacher or boss",
    en: [
      "Thank you for your patience and guidance this year. Wishing you good health and every success in {year}.",
      "I learned a great deal from you this year. Happy New Year to you and your family.",
    ],
    hi: [
      "आपके मार्गदर्शन के लिए हृदय से धन्यवाद। नव वर्ष आपके लिए सुख, स्वास्थ्य और सफलता लाए।",
      "आपसे बहुत कुछ सीखने को मिला। आपको और आपके परिवार को नव वर्ष की शुभकामनाएँ।",
    ],
  },
  funny: {
    label: "Funny",
    en: [
      "May your phone battery, your patience and your snacks all last longer in {year}.",
      "New year, same you. Thank goodness. Please do not upgrade.",
      "My resolution is to annoy you a little less. Let us see how January goes.",
      "May your Wi-Fi be strong and your relatives' questions be few. Happy New Year!",
    ],
    hi: [
      "जिम जाने का वादा फिर से मुबारक हो! इस बार फ़रवरी तक तो निभा लेना।",
      "नया साल, पुराने हम, और वही पुराना उधार। {year} मुबारक हो!",
    ],
  },
} as const;
export type WishFor = keyof typeof WISHES;

/** First words to finish yourself. */
export const STARTERS = ["My favourite memory of us is ", "This year you helped me ", "In {year} we have to "];

export const PROMISES = ["One chai, on me", "A movie night", "A long phone call", "Home-cooked dinner", "One big favour", "A trip together"];

export const fill = (text: string, name: string, year: number) => text.replaceAll("{name}", name).replaceAll("{year}", String(year));

/** The wish that belongs to a ready-made card, also after its title or song was changed. */
export const wishOf = (card: Card) => (card.custom ? "" : (READY.find((r) => r.design === card.design && r.sticker === card.sticker && r.font === card.font)?.message ?? ""));

/** True for text that nobody typed: a wish from this list or from a ready-made card. Another one may replace it. */
export function isReadyWish(text: string, name: string, year: number) {
  const t = text.trim();
  return [...READY.map((r) => r.message), ...Object.values(WISHES).flatMap((w) => [...w.en, ...w.hi])].some((x) => fill(x, name, year) === t);
}
