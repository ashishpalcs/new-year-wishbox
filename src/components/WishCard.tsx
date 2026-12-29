import { CARDS, PAINTS, type Card, type CardDesign, type CardFont, type Sticker } from "@/lib/options";

export const FONT_CLASS: Record<CardFont, string> = { hand: "font-hand", fancy: "font-fancy", classic: "font-display" };

const ring = (n: number) => Array.from({ length: n }, (_, i) => (360 / n) * i);
const flower = (x: number, y: number, r: number, fill: string, heart = "url(#a-ball)") => (
  <g key={`${x}-${y}`}>
    {ring(8).map((a) => (
      <ellipse key={a} cx={x} cy={y - r * 0.6} rx={r * 0.32} ry={r * 0.5} fill={fill} transform={`rotate(${a} ${x} ${y})`} />
    ))}
    <circle cx={x} cy={y} r={r * 0.3} fill={heart} />
  </g>
);
const burst = (x: number, y: number, r: number) => (
  <g key={`${x}-${y}`} stroke="#f0bd4c" strokeLinecap="round">
    {ring(18).map((a, i) => (
      <path key={a} d={`M${x} ${y - r * 0.3}V${y - r * (i % 2 ? 0.7 : 1)}`} strokeWidth="1.3" transform={`rotate(${a} ${x} ${y})`} />
    ))}
  </g>
);
const leaf = (x: number, y: number, a: number) => (
  <path key={`${x}-${y}-${a}`} d={`M${x} ${y}q9-13 0-28q-9 15 0 28Z`} fill="url(#a-green)" transform={`rotate(${a} ${x} ${y})`} />
);

const COVER: Record<CardDesign, React.ReactNode> = {
  gold: (
    <>
      {burst(42, 44, 34)}
      {burst(158, 34, 24)}
      {burst(165, 212, 32)}
      {burst(34, 218, 22)}
      {[[95, 22], [120, 60], [18, 92], [184, 82], [98, 232], [16, 168], [186, 160]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="1.6" fill="#ffd98a" />
      ))}
    </>
  ),
  marigold: (
    <>
      {[14, 57, 100, 143, 186].map((x, i) =>
        Array.from({ length: [6, 3, 2, 3, 6][i] }, (_, n) => flower(x, 8 + n * 19, 12, n % 2 ? "#c93a12" : "#ffd84a", n % 2 ? "#8f1e0a" : "#e07a10")),
      )}
      {[14, 57, 100, 143, 186].map((x, i) => flower(x, 243 - (i % 2) * 8, 13, i % 2 ? "#c93a12" : "#ffd84a", "#a83208"))}
    </>
  ),
  garden: (
    <>
      {[[8, 60, 70], [18, 38, 110], [40, 20, 140], [66, 10, 160], [8, 30, 40], [192, 190, -110], [182, 212, -70], [160, 230, -40], [134, 240, -20], [192, 220, -140]].map(([x, y, a]) => leaf(x, y, a))}
      {flower(24, 24, 20, "url(#a-petal)")}
      {flower(58, 26, 12, "url(#a-blush)")}
      {flower(176, 226, 20, "url(#a-bloom)", "#a34c0a")}
      {flower(142, 226, 12, "url(#a-petal)")}
    </>
  ),
  rose: (
    <>
      {[[28, 30, 1.5, -18], [70, 18, 0.8, 12], [168, 34, 1.2, 20], [180, 88, 0.7, -10], [16, 92, 0.8, 8], [30, 214, 1.3, 14], [100, 236, 0.8, -8], [172, 212, 1.6, -16], [130, 24, 0.6, 0]].map(([x, y, s, r]) => (
        <path key={`${x}-${y}`} d="M0 10C-18-3-9-14-3-11Q0-9 0-6 0-9 3-11C9-14 18-3 0 10Z" fill="url(#a-petal)" opacity=".85" transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} />
      ))}
    </>
  ),
  emerald: (
    <g fill="none" stroke="url(#a-gold)" strokeWidth="1.3">
      {[0, 50, 100, 150, 200].flatMap((x) => [10, 19, 28].flatMap((r) => [
        <circle key={`t${x}-${r}`} cx={x} cy="0" r={r * 1.6} />,
        <circle key={`b${x}-${r}`} cx={x} cy="250" r={r * 1.6} />,
      ]))}
    </g>
  ),
  champagne: (
    <>
      {[[30, 214, 13], [56, 232, 9], [170, 222, 15], [148, 238, 7], [184, 188, 8], [16, 184, 7], [26, 34, 9], [48, 18, 6], [170, 28, 11], [186, 56, 6], [146, 16, 5], [100, 238, 6]].map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="url(#a-pearl)" opacity=".9" />
      ))}
      <rect x="9" y="9" width="182" height="232" rx="6" fill="none" stroke="#9a6415" strokeWidth="1.2" />
      <rect x="13" y="13" width="174" height="224" rx="4" fill="none" stroke="#9a6415" strokeWidth=".6" />
    </>
  ),
};

const STICKER_ART: Record<Sticker, React.ReactNode> = {
  sparkle: (
    <>
      <path d="M22 3q2 16 17 19-15 3-17 19Q20 25 5 22 20 19 22 3Z" fill="url(#a-gold)" />
      <path d="M39 30q1 7 8 8-7 1-8 8-1-7-8-8 7-1 8-8Z" fill="url(#a-gold)" />
    </>
  ),
  heart: <path d="M24 43C-6 23 8 3 19 8q4 2 5 7 1-5 5-7c11-5 25 15-5 35Z" fill="url(#a-petal)" />,
  cheers: (
    <>
      {[-1, 1].map((s) => (
        <g key={s} transform={`translate(24 26) scale(${s} 1) rotate(14)`}>
          <path d="M3-16h13q1 16-6.5 17T3-16Z" fill="url(#a-pearl)" />
          <path d="M3.3-9h12.4q-.7 9-6.2 10T3.3-9Z" fill="url(#a-ball)" />
          <path d="M9.5 1v14M4 16h11" stroke="url(#a-gold)" strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
      <path d="M24 2v5M16 4l2 4M32 4l-2 4" stroke="#f6c453" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  diya: (
    <>
      <circle cx="24" cy="17" r="17" fill="url(#a-glow)" />
      <path d="M24 4q9 12 0 22-9-10 0-22Z" fill="url(#a-ball)" />
      <path d="M24 13q4 7 0 12-4-5 0-12Z" fill="#fff8d8" />
      <path d="M3 27q21 7 42 0-4 17-21 17T3 27Z" fill="url(#a-wood)" />
      <path d="M8 33q16 6 32 0" stroke="#f6c453" strokeWidth="2" strokeDasharray="2 3" fill="none" />
    </>
  ),
  flower: flower(24, 24, 22, "url(#a-blush)"),
  sun: (
    <>
      {ring(12).map((a) => (
        <path key={a} d="M24 2l3 9h-6Z" fill="url(#a-gold)" transform={`rotate(${a} 24 24)`} />
      ))}
      <circle cx="24" cy="24" r="12" fill="url(#a-ball)" />
    </>
  ),
};

export function StickerArt({ type, className }: { type: Sticker; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      {STICKER_ART[type]}
    </svg>
  );
}

type Cover = Pick<Card, "design" | "sticker" | "font" | "title"> & { custom?: Card["custom"] };

function CustomCover({ card, custom, className }: { card: Cover; custom: NonNullable<Card["custom"]>; className: string }) {
  const place = { top: "items-start pt-[14cqw]", middle: "items-center", bottom: "items-end pb-[14cqw]" }[custom.place];
  return (
    <div className={`card-paper relative overflow-hidden ${className}`} style={{ background: PAINTS[custom.bg].color, color: PAINTS[custom.ink].color }}>
      <svg viewBox="0 0 200 250" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true">
        {custom.pattern !== "none" && COVER[custom.pattern]}
        {custom.strokes.map((s, i) => (
          <polyline key={i} points={s.points.join(" ")} fill="none" stroke={PAINTS[s.color].color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {custom.stickers.map((s, i) => (
          <g key={i} transform={`translate(${s.x} ${s.y}) rotate(${s.turn}) scale(${s.size / 48}) translate(-24 -24)`}>
            {STICKER_ART[s.type]}
          </g>
        ))}
      </svg>
      <div className={`absolute inset-0 flex justify-center px-[10cqw] text-center ${place}`}>
        <p className={`${FONT_CLASS[card.font]} w-full text-[12.5cqw] leading-[1.15] [overflow-wrap:anywhere]`}>{card.title}</p>
      </div>
    </div>
  );
}

export function CardCover({ card, className = "" }: { card: Cover; className?: string }) {
  if (card.custom) return <CustomCover card={card} custom={card.custom} className={className} />;
  const c = CARDS[card.design];
  return (
    <div className={`card-paper relative overflow-hidden ${className}`} style={{ background: c.bg, color: c.ink }}>
      <svg viewBox="0 0 200 250" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true">
        {COVER[card.design]}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-[4cqw] px-[12cqw] text-center">
        <StickerArt type={card.sticker} className="w-[24cqw] drop-shadow-md" />
        <p className={`${FONT_CLASS[card.font]} w-full text-[11.5cqw] leading-[1.15] [overflow-wrap:anywhere]`}>{card.title}</p>
      </div>
      <div className="card-sheen" />
    </div>
  );
}

/** A folded card. The cover swings open to show the wish. */
export function WishCard({ card, open, message, from, preview, className = "" }: { card: Card; open: boolean; message: string; from: string; preview?: boolean; className?: string }) {
  const c = card.custom ? CARDS.gold : CARDS[card.design];
  return (
    <div className={`wish-card ${className}`} data-open={open}>
      <div className="wish-card-body">
        <div className="card-paper absolute inset-0 flex flex-col p-[8cqw] text-left" style={{ background: c.paper, color: c.text }} aria-hidden={!open}>
          <p data-testid={preview ? undefined : "message"} tabIndex={preview ? undefined : open ? 0 : -1} className={`${FONT_CLASS[card.font]} min-h-0 flex-1 overflow-y-auto whitespace-pre-wrap text-lg leading-snug [overflow-wrap:anywhere]`}>
            {message}
          </p>
          <div className="mt-3 flex items-end justify-between gap-3 border-t border-current/25 pt-3">
            <p className={`${FONT_CLASS[card.font]} min-w-0 text-lg leading-tight [overflow-wrap:anywhere]`}>{from}</p>
            {(!card.custom || card.custom.stickers[0]) && <StickerArt type={card.custom ? card.custom.stickers[0].type : card.sticker} className="w-9 shrink-0" />}
          </div>
        </div>
        <CardCover card={card} className="wish-card-cover" />
      </div>
    </div>
  );
}
