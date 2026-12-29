import type { Card } from "./options";

export type ReadyCard = Pick<Card, "design" | "sticker" | "font" | "title" | "song"> & { name: string; message: string };

/** Finished cards, each with a wish of its own. A friend can send one as it is, or make it theirs. */
export const READY: ReadyCard[] = [
  { name: "Midnight toast", design: "gold", sticker: "cheers", font: "hand", title: "Cheers to us", song: "bells", message: "Here's to everything we survived, everything we laughed at, and everything still to come. Happy New Year!" },
  { name: "Diya light", design: "marigold", sticker: "diya", font: "classic", title: "नया साल मुबारक", song: "diya", message: "नया साल आपके जीवन में खुशियाँ, सेहत और सफलता लाए। आपको और आपके पूरे परिवार को ढेर सारी शुभकामनाएँ।" },
  { name: "Fresh starts", design: "garden", sticker: "flower", font: "fancy", title: "Fresh starts", song: "sunrise", message: "May this year give you room to grow, time to rest and plenty of good news." },
  { name: "Make a wish", design: "lanterns", sticker: "lantern", font: "fancy", title: "Make a wish", song: "sky", message: "I let one lantern go for you tonight. May everything you are hoping for find its way to you this year." },
  { name: "With love", design: "rose", sticker: "heart", font: "fancy", title: "With all my love", song: "auld", message: "You made my year better just by being in it. I can't wait to see what we do next." },
  { name: "Good work", design: "emerald", sticker: "sparkle", font: "classic", title: "Happy New Year", song: "joy", message: "Thank you for a year of good work and good humour. Wishing you and your family health, rest and happy surprises." },
  { name: "Kite day", design: "kites", sticker: "kite", font: "round", title: "Fly high", song: "mela", message: "May your year go up like a kite on a windy afternoon: high, happy and a little bit wild." },
  { name: "Rangoli", design: "rangoli", sticker: "flower", font: "sign", title: "शुभ नववर्ष", song: "mela", message: "रंगोली के रंगों जैसा सुंदर हो आपका नया साल। घर में हँसी रहे और मन में सुकून।" },
  { name: "Just for laughs", design: "party", sticker: "smile", font: "round", title: "New year, who dis?", song: "parade", message: "May your phone battery, your patience and your snacks all last longer this year. Happy New Year!" },
  { name: "A brighter year", design: "palace", sticker: "sun", font: "classic", title: "A brighter year", song: "sunrise", message: "Wishing you calm mornings, brave decisions and a year that is kinder than the last." },
  { name: "Quiet night", design: "lights", sticker: "moon", font: "hand", title: "Rest, then shine", song: "chandni", message: "No big plans and no hurry. Just a calm year, warm evenings and people who feel like home." },
  { name: "Chai time", design: "champagne", sticker: "chai", font: "sign", title: "चाय पे मिलते हैं", song: "diya", message: "नया साल, वही पुरानी यारी। चाय तुम्हारी, गपशप मेरी। जल्दी मिलते हैं।" },
  { name: "Thank you", design: "garden", sticker: "heart", font: "hand", title: "Thank you", song: "joy", message: "Thank you for being there for me this year. I'm so glad we get to start another one together." },
  { name: "Let's celebrate", design: "gold", sticker: "rocket", font: "round", title: "Let's celebrate", song: "parade", message: "New year, same us, louder music. Save me a dance and the last samosa." },
  { name: "For parents", design: "marigold", sticker: "laddoo", font: "fancy", title: "आप हैं तो घर है", song: "chandni", message: "हर साल की सबसे अच्छी बात आपका साथ है। आपको अच्छी सेहत, सुकून और ढेर सारी मुस्कान मिले।" },
  { name: "Far away", design: "lanterns", sticker: "moon", font: "hand", title: "Under the same sky", song: "chandni", message: "We may be far apart tonight, but we are looking at the same sky. Keep a long call and a longer hug ready for me." },
];
