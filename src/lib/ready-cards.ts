import type { Card } from "./options";

/** Finished cards. A friend can send one as it is, or change the words. */
export const READY: (Pick<Card, "design" | "sticker" | "font" | "title" | "song"> & { name: string; message: string })[] = [
  { name: "Midnight toast", design: "gold", sticker: "cheers", font: "hand", title: "Cheers to us", song: "bells", message: "Here's to everything we survived, everything we laughed at, and everything still to come. Happy New Year!" },
  { name: "Diya light", design: "marigold", sticker: "diya", font: "classic", title: "नया साल मुबारक", song: "diya", message: "नया साल आपके जीवन में खुशियाँ, सेहत और सफलता लाए। नववर्ष की हार्दिक शुभकामनाएँ!" },
  { name: "Fresh starts", design: "garden", sticker: "flower", font: "fancy", title: "Fresh starts", song: "sunrise", message: "May this year give you room to grow, time to rest and plenty of good news." },
  { name: "With love", design: "rose", sticker: "heart", font: "fancy", title: "With all my love", song: "auld", message: "You made my year better just by being in it. I can't wait to see what we do next." },
  { name: "New sunrise", design: "emerald", sticker: "sun", font: "classic", title: "A brighter year", song: "sunrise", message: "Wishing you calm mornings, brave decisions and a year that is kinder than the last." },
  { name: "Sparkle", design: "champagne", sticker: "sparkle", font: "classic", title: "Happy New Year", song: "auld", message: "May the new year bring you good health, calm days and plenty of reasons to smile." },
  { name: "Party time", design: "gold", sticker: "sparkle", font: "fancy", title: "Let's celebrate!", song: "parade", message: "New year, same us, louder music. Save me a dance!" },
  { name: "Thank you", design: "garden", sticker: "heart", font: "hand", title: "Thank you", song: "sky", message: "Thank you for being there for me this year. I'm so glad we get to start another one together." },
  { name: "Just for laughs", design: "marigold", sticker: "sun", font: "hand", title: "New year, who dis?", song: "parade", message: "May your phone battery, your patience and your snacks all last longer this year. Happy New Year!" },
];
