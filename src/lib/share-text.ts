/** Words that go with a link. Short, and in the first person, because they are sent by the owner. */
export const boxText = (url: string, year: number, when: "early" | "today" | "open") =>
  ({
    early: `I made a New Year wish box. Leave a wish inside. I can't open it until ${year} begins: ${url}`,
    today: `Last day. My wish box opens at midnight. Is your wish in it? ${url}`,
    open: `Happy New Year! Leave a wish in my box. I can read it right away: ${url}`,
  })[when];
export const cardText = (url: string, to: string) => `${to ? `${to}, I` : "I"} made you a New Year card. Tap to open it, and turn the sound on: ${url}`;
/** For a card on a Status, which everyone in the phone book can see: no names, and no link to the card itself. */
export const statusText = (url: string) => `Happy New Year! Make your own card: ${url}`;
export const codeNote = (url: string) => `My Wish Box. PRIVATE, do not forward.\nThis opens my box: ${url}`;

// Half an emoji, left by a cut, would make encodeURIComponent throw.
export const whatsapp = (text: string) => `https://wa.me/?text=${encodeURIComponent(text.replace(/\p{Surrogate}/gu, ""))}`;
