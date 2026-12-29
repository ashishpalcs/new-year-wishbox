import { contrast, mix } from "@/lib/card-tools";
import { CARDS, DEFAULT_TITLE, type Card, type CardFont, type Sticker } from "@/lib/options";
import { CoverArt, coverColors, isHindi, titleSize, type Cover } from "./art/CoverArt";
import { STICKER_ART } from "./art/stickers";

export const FONT_CLASS: Record<CardFont, string> = { hand: "font-hand", fancy: "font-fancy", classic: "font-display", round: "font-round", sign: "font-sign" };

export function StickerArt({ type, className }: { type: Sticker; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      {STICKER_ART[type]}
    </svg>
  );
}

const PLACE = { top: "justify-start pt-[14cqw]", middle: "justify-center", bottom: "justify-end pb-[14cqw]" };
/** The front of a card. `shine` runs a glint over it once. */
export function CardCover({ card, className = "", shine }: { card: Cover; className?: string; shine?: boolean }) {
  const { from, to, ink } = coverColors(card);
  const title = card.title.trim() || DEFAULT_TITLE;
  return (
    <div className={`card-paper relative overflow-hidden ${className}`} style={{ background: `linear-gradient(160deg,${from},${to})`, color: ink }}>
      <svg viewBox="0 0 200 250" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true">
        <CoverArt card={card} />
      </svg>
      <div className={`absolute inset-0 flex flex-col items-center gap-[4cqw] px-[14cqw] text-center ${PLACE[card.custom?.place ?? "middle"]}`}>
        {!card.custom && <StickerArt type={card.sticker} className="w-[24cqw] shrink-0" />}
        <p className={`${FONT_CLASS[card.font]} w-full text-balance [overflow-wrap:anywhere]`} style={{ fontSize: `${titleSize(title)}cqw`, lineHeight: isHindi(title) ? 1.35 : 1.15 }}>
          {title}
        </p>
      </div>
      <div className="card-light" />
      {shine && <div className="card-sheen" />}
    </div>
  );
}

/** Paper, ink and ornament on the inside. A card made from scratch takes them from its own colours. */
function insideColors(card: Cover) {
  const { from, to, ink } = coverColors(card);
  const ready = card.custom ? card.custom.base && CARDS[card.custom.base] : CARDS[card.design];
  const paper = ready ? ready.paper : mix("#fffaf0", from, contrast(from, "#fffaf0") < 2.6 ? 0.16 : 0.04);
  const text = ready ? ready.text : ([ink, from, to].find((c) => contrast(c, paper) >= 7) ?? "#4a1a10");
  return { paper, text, trim: [from, to, ink].find((c) => contrast(c, paper) >= 2) ?? "#b9801f" };
}

/** Letter height of a wish in hundredths of the card's width: the largest one with which it fits the page. */
export function wishSize(message: string) {
  const tall = isHindi(message) ? 1.6 : 1.4;
  const lines = (perLine: number) => {
    let count = 0;
    for (const line of message.split("\n")) {
      let used = Infinity;
      for (const word of line.split(" ")) {
        const long = [...word].length;
        if (used + 1 + long > perLine) [used, count] = [long, count + Math.ceil((long || 1) / perLine)];
        else used += 1 + long;
      }
    }
    return count;
  };
  return [14, 12, 10.5, 9.2, 8.2, 7.2, 6.4, 5.6].find((size) => lines(158 / size) * size * tall <= 66) ?? 5;
}
/** On small phones the letters stop shrinking at 16 px, and the card grows instead. */
const letters = (size: number) => ({ fontSize: `max(${size}cqw, min(16px, 7cqw))` });

/** True when a wish already begins with its reader's name, so that the name is not said twice. */
export function greets(message: string, to: string) {
  const start = message.slice(0, 40).toLocaleLowerCase();
  const name = to.trim().toLocaleLowerCase();
  const first = name.split(/\s+/)[0];
  return start.includes(name) || (first.length > 1 && start.split(/[^\p{L}\p{M}]+/u).includes(first));
}

function Flourish() {
  return (
    <svg viewBox="0 0 120 22" className="mx-auto w-[46cqw] shrink-0" fill="none" stroke="var(--trim)" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
      {[1, -1].map((side) => (
        <g key={side} transform={`translate(60 12) scale(${side} 1)`}>
          <path d="M12-1.5C20-7 32-7 38.5-1.5c4.5 4 10.5 2.5 10.5-1.5 0-3-4.5-3.5-5-.5" />
          <path d="M19-3.5c3 5 8.5 6.5 13 3.5-4.5-1.5-8.5-3-13-3.5Z" fill="var(--trim)" stroke="none" opacity=".75" />
          <circle cx="54" cy="-1" r="1.3" fill="var(--trim)" stroke="none" />
        </g>
      ))}
      <path d="M60 1.5 62.4 8 69 10.5 62.4 13 60 19.5 57.6 13 51 10.5 57.6 8Z" fill="var(--trim)" stroke="none" />
    </svg>
  );
}

/** A folded card. The cover swings open to show the wish, and a long wish unfolds further down. */
export function WishCard({ card, open, to = "", message, from, preview, className = "" }: { card: Card; open: boolean; to?: string; message: string; from: string; preview?: boolean; className?: string }) {
  const { paper, text, trim } = insideColors(card);
  const font = FONT_CLASS[card.font];
  const size = wishSize(message);
  const sticker = card.custom ? card.custom.stickers[0]?.type : card.sticker;
  return (
    <div className={`wish-card ${className}`} data-open={open}>
      <div className="wish-card-body">
        <div className="wish-card-leaf" aria-hidden={!open}>
          <div className="wish-card-paper" style={{ backgroundColor: paper, color: text, "--trim": trim } as React.CSSProperties}>
            <Flourish />
            {to.trim() && !greets(message, to) && (
              <p className={`${font} mt-[3cqw] text-left leading-tight [overflow-wrap:anywhere]`} style={letters(6.6)}>
                Dear {to.trim()},
              </p>
            )}
            <p
              data-testid={preview ? undefined : "message"}
              className={`${font} my-auto w-full whitespace-pre-wrap py-[4cqw] [overflow-wrap:anywhere] ${size > 7 ? "text-balance text-center" : "text-pretty text-left"}`}
              style={{ ...letters(size), lineHeight: isHindi(message) ? 1.6 : 1.4 }}
            >
              {message}
            </p>
            <div className="wish-card-sign">
              {sticker && <StickerArt type={sticker} className="w-[14cqw] shrink-0" />}
              <p className={`${font} ml-auto text-right leading-tight [overflow-wrap:anywhere]`} style={letters(6.6)}>
                {from}
              </p>
            </div>
          </div>
        </div>
        <CardCover card={card} className="wish-card-cover" />
        <div className="wish-card-back" style={{ backgroundColor: paper }} aria-hidden="true" />
      </div>
    </div>
  );
}

/** A promise from the sender, as a golden ticket. */
export function PromiseTicket({ text, from, className = "" }: { text: string; from: string; className?: string }) {
  return (
    <div className={`ticket ${className}`}>
      <svg viewBox="0 0 24 24" className="ticket-star" aria-hidden="true">
        <path d="M12 2.4 14.7 8.7 21.5 9.3 16.4 13.8 17.9 20.5 12 17 6.1 20.5 7.6 13.8 2.5 9.3 9.3 8.7Z" fill="#a4600f" stroke="#a4600f" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      <p className="text-balance text-sm font-semibold leading-snug [overflow-wrap:anywhere]">{from.trim() || "Someone"} promises you</p>
      <p className="mt-0.5 font-hand text-2xl leading-tight text-balance [overflow-wrap:anywhere]">{text}</p>
    </div>
  );
}
