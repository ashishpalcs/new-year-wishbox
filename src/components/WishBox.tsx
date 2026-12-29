import { THEMES, type Look, type Theme, type Topper, type Wrap } from "@/lib/options";

// Satin ribbons: highlight, fold, the side in the shade, and the inside of the bow. The colour itself comes from THEMES.
const SATIN = {
  gold: { hi: "#fff4cf", lo: "#a9691a", dim: "#d2943a", deep: "#7a430a" },
  cream: { hi: "#ffffff", lo: "#c08f52", dim: "#d8b381", deep: "#9a6a34" },
  red: { hi: "#ff9b82", lo: "#8c1710", dim: "#a8241a", deep: "#5f0b09" },
};
const RIBBON: Record<Theme, keyof typeof SATIN> = { coral: "gold", gold: "cream", emerald: "gold", rose: "cream", marigold: "cream", ivory: "red", night: "gold", cocoa: "gold" };

const STAR = "M0-9 2.6-3.2 8.6-2.8 4 1.3 5.3 7.3 0 4.2-5.3 7.3-4 1.3-8.6-2.8-2.6-3.2Z";
const HEART = "M0 7.5C-10 .5-7.5-7.5-3.5-7.5-1.5-7.5-.3-6 0-4.5.3-6 1.5-7.5 3.5-7.5 7.5-7.5 10 .5 0 7.5Z";
const PETAL = "M0-1.5C-4-4-3.5-9.5 0-9.5S4-4 0-1.5Z";
const at = (x: number, y: number, turn: number, size: number, d: string) => `<path transform='translate(${x} ${y}) rotate(${turn}) scale(${size})' d='${d}'/>`;
/** One motif large and one small, half a tile apart, so the paper never looks like a chessboard. */
const scatter = (d: string, turn: number) => at(10, 10, -turn, 1, d) + at(30, 30, turn, 0.8, d);
const bloom = (x: number, y: number, size: number) => [0, 72, 144, 216, 288].map((a) => at(x, y, a, size, PETAL)).join("") + `<circle cx='${x}' cy='${y}' r='${1.9 * size}'/>`;
/** Drawn on a 40 by 40 tile, printed in the colour of the ribbon. */
const PAPERS: Record<Wrap, string> = {
  plain: "",
  stars: scatter(STAR, 12),
  hearts: scatter(HEART, 14),
  flowers: bloom(10, 10, 1) + bloom(30, 30, 0.85),
  stripes: "<path stroke-width='6' d='M-5 5 5-5M-5 45 45-5M35 45 45 35'/><path stroke-width='1.5' d='M-5 25 25-5M15 45 45 15'/>",
  dots: "<circle cx='10' cy='10' r='5'/><circle cx='30' cy='30' r='5'/><circle cx='30' cy='10' r='1.7'/><circle cx='10' cy='30' r='1.7'/>",
};
const paper = (wrap: Wrap, ink: string) =>
  PAPERS[wrap] ? `url("data:image/svg+xml,${`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40' fill='${ink}' stroke-linecap='square' ${wrap === "stripes" ? `stroke='${ink}'` : ""}>${PAPERS[wrap]}</svg>`.replaceAll("#", "%23")}")` : "none";

/** The ends of the bow, lying on the lid. */
const TAILS = (
  <>
    <path d="M-4-2C-6 8-12 14-15 25l5-2 4 4C-4 17 0 10 4 3Z" />
    <path d="M-2-4C9-4 17 0 27 1l-3 4.5 2.5 5C17 8 9 7-1 5Z" />
    <circle r="5" />
  </>
);

const spin = (n: number, turn = 0) => Array.from({ length: n }, (_, i) => (360 / n) * i + turn);
/** What sits on the lid, on a 120 by 90 grid. The point 60,86 touches the lid. */
const TOPS: Record<Topper, (satin: keyof typeof SATIN) => React.ReactNode> = {
  bow: (s) => (
    <>
      <path d="M58 70C20 76-4 50 8 30S50 30 60 66Z" fill={`url(#a-${s})`} />
      <path d="M62 70c38 6 62-20 50-40S70 30 60 66Z" fill={`url(#a-${s})`} />
      <path d="M55 65C32 66 12 52 18 39s26 0 37 26ZM65 65c23 1 43-13 37-26s-26 0-37 26Z" fill={SATIN[s].deep} opacity=".72" />
      <path d="M57 66C36 44 34 18 48 16s14 26 12 50ZM63 66c21-22 23-48 9-50S58 42 60 66Z" fill={`url(#a-${s})`} />
      <path d="M56 58C46 42 44 26 50 24s8 18 6 34ZM64 58c10-16 12-32 6-34s-8 18-6 34Z" fill={SATIN[s].deep} opacity=".6" />
      <path d="M10 34q8-10 22-3M110 34q-8-10-22-3M44 24q2-5 6-5M69 19q4 0 6 5" stroke={SATIN[s].hi} strokeWidth="2.5" strokeLinecap="round" fill="none" opacity=".85" />
      <path d="M50 70Q32 74 18 66M70 70q18 4 32-4" stroke={SATIN[s].deep} strokeWidth="1.3" strokeLinecap="round" fill="none" opacity=".4" />
      <rect x="48" y="56" width="24" height="23" rx="9" fill={`url(#a-${s})`} />
      <path d="M54 60q-2 8 0 15M60 58v19M66 60q2 8 0 15" stroke={SATIN[s].deep} strokeWidth="1.3" strokeLinecap="round" fill="none" opacity=".45" />
    </>
  ),
  diya: () => (
    <>
      <path d="M12 58q48 13 96 0-7 28-34 28H46Q19 86 12 58Z" fill="url(#a-wood)" />
      <path d="M12 58q48 13 96 0-1 5-3 9-45 12-90 0-2-4-3-9Z" fill="#fff" opacity=".12" />
      <ellipse cx="60" cy="58.5" rx="48" ry="7.5" fill="#6b2c12" />
      <ellipse cx="60" cy="59.5" rx="41" ry="5" fill="url(#a-ball)" />
      <path d="M22 70q38 10 76 0" stroke="#f6c453" strokeWidth="3" strokeLinecap="round" strokeDasharray=".1 7" fill="none" />
      <path d="M30 78q30 7 60 0" stroke="#ffe3a0" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity=".7" />
      <path d="M58 60q-1-7 2-10 3 3 2 10Z" fill="#3a1408" />
    </>
  ),
  flower: () => (
    <>
      <path d="M56 76C38 62 20 64 6 74c14 13 34 14 50 2ZM64 76c18-14 36-12 50-2-14 13-34 14-50 2Z" fill="url(#a-green)" />
      <path d="M54 76Q32 68 14 74M66 76q22-8 40-2" stroke="#cfe08a" strokeWidth="1.3" fill="none" opacity=".6" />
      {[
        { n: 15, r: 38, w: 9.5, fill: "#c93a14", edge: "#7c1d0a" },
        { n: 13, r: 30, w: 8.5, fill: "#e8641a", edge: "#a53c0c" },
        { n: 11, r: 22, w: 7.5, fill: "#f58f22", edge: "#c25a10" },
        { n: 8, r: 14, w: 6, fill: "#ffb93a", edge: "#dd7f16" },
      ].map((ring, i) => (
        <g key={ring.n} transform="translate(60 46) scale(1 .94)">
          {spin(ring.n, i * 11).map((a) => (
            <path key={a} d={`M0 0C${-ring.w * 1.3} ${-ring.r * 0.5} ${-ring.w} ${-ring.r} ${-ring.w * 0.3} ${-ring.r * 0.94}Q0 ${-ring.r * 1.06} ${ring.w * 0.3} ${-ring.r * 0.94}C${ring.w} ${-ring.r} ${ring.w * 1.3} ${-ring.r * 0.5} 0 0Z`} fill={ring.fill} stroke={ring.edge} strokeWidth=".8" transform={`rotate(${a})`} />
          ))}
        </g>
      ))}
      <circle cx="60" cy="46" r="7" fill="url(#a-bloom)" />
      <circle cx="60" cy="46" r="38" fill="url(#a-glow)" opacity=".35" />
    </>
  ),
  star: () => (
    <>
      <g transform="translate(60 48)">
        {spin(5).map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <path d="M0 0V-46L-11-15.5Z" fill="#ffe9a6" />
            <path d="M0 0V-46L11-15.5Z" fill="#d1851c" />
            <path d="M0 0 11-15.5 0-46" fill="#fff" opacity={a === 72 || a === 144 ? 0 : 0.12} />
          </g>
        ))}
        <path d="M0-46 11-15.5 43.7-14.2 18-6" fill="#fff" opacity=".22" />
        <path d="M0-46-11-15.5-43.7-14.2-17.8 5.9-27 37.2 0 19.1 27 37.2 17.8 5.9 43.7-14.2 11-15.5Z" fill="none" stroke="#fff3c4" strokeWidth="1.4" strokeLinejoin="round" opacity=".8" />
      </g>
      <path d="M96 10q1.5 8 9 9-7.5 1-9 9-1.5-8-9-9 7.5-1 9-9Z" fill="#fff6d6" />
      <path d="M22 60q1 5 6 6-5 1-6 6-1-5-6-6 5-1 6-6Z" fill="#fff6d6" />
    </>
  ),
};

/** A name in letters, each with its vowel signs, so that Hindi is never cut in the middle of one. */
function lettersOf(name: string) {
  const all: string[] = name.trim().replace(/\s+/g, " ").match(/\P{M}\p{M}*/gu) ?? [];
  return all.length > 14 ? [...all.slice(0, 14).join("").replace(/[\s्]+$/u, "").match(/\P{M}\p{M}*/gu)!, "…"] : all;
}

const SPARKS = Array.from({ length: 10 }, (_, i) => ({
  left: `${26 + ((i * 37) % 48)}%`,
  animationDelay: `${((i * 7) % 10) / 3}s`,
  animationDuration: `${2.6 + (i % 4) * 0.4}s`,
  "--drift": `${((i * 29) % 30) - 15}cqw`,
}));

/**
 * The wish box, built from CSS 3D planes and sized by its own width.
 * A parent can set `--leak` from 0 to 1 to let light shine out under the lid.
 */
export function WishBox({ look, name = "", open = false, className = "" }: { look: Look; name?: string; open?: boolean; className?: string }) {
  const c = THEMES[look.theme];
  const satin = RIBBON[look.theme];
  const tone = SATIN[satin];
  const letters = lettersOf(name);
  const label = letters.join("");
  return (
    <div
      className={`wb ${className}`}
      data-open={open}
      aria-hidden="true"
      style={{ "--box": c.box, "--dark": c.dark, "--dusk": `${c.dark}73, ${c.dark}b3`, "--ribbon": c.ribbon, "--hi": tone.hi, "--lo": tone.lo, "--dim": tone.dim, "--deep": tone.deep, "--paper": paper(look.wrap, c.ribbon) } as React.CSSProperties}
    >
      <div className="wb-halo" />
      {/* Painted from back to front: the walls behind, the light, the walls in front with the lid, the tag. */}
      <div className="wb-stage">
        <div className="wb-tilt">
          <div className="wb-shadow" />
          <div className="wb-wall wb-back" />
          <div className="wb-wall wb-left" />
          <div className="wb-inside" />
        </div>
      </div>
      <div className="wb-beam" />
      <div className="wb-stage">
        <div className="wb-tilt">
          <div className="wb-face wb-right wb-dim" />
          <div className="wb-face wb-front" />
          <div className="wb-lid">
            <div className="wb-lip wb-lip-right wb-dim" />
            <div className="wb-lip wb-lip-front" />
            <div className="wb-top">
              {look.topper === "bow" && (
                <svg viewBox="-31 -31 62 62">
                  <g fill="#3d0c00" opacity=".4" transform="translate(1 1.2)">{TAILS}</g>
                  <g fill={`url(#a-${satin})`}>{TAILS}</g>
                </svg>
              )}
            </div>
            <svg className="wb-topper" viewBox="0 0 120 90">
              {TOPS[look.topper](satin)}
            </svg>
            {look.topper === "diya" && <div className="wb-flame" />}
          </div>
        </div>
      </div>
      <div className="wb-stage">
        <div className="wb-tilt">
          {label && (
            <div key={label} className="wb-tag font-hand" style={{ "--letters": Math.max(5, letters.length) } as React.CSSProperties}>
              <span>{label}</span>
            </div>
          )}
        </div>
      </div>
      {open && (
        <div className="wb-sparks">
          {SPARKS.map((s, i) => (
            <i key={i} style={s as React.CSSProperties} />
          ))}
        </div>
      )}
    </div>
  );
}
