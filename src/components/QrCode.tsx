import { encode } from "uqr";

const QUIET = 4; // empty modules around the code, which cameras need to find it
const SOFT = 0.42; // radius of the outer corners

/** All dark modules as one shape: neighbours grow together, and only outer corners are round. */
function shape(rows: boolean[][]) {
  const dark = (x: number, y: number) => !!rows[y]?.[x];
  let d = "";
  rows.forEach((row, y) =>
    row.forEach((on, x) => {
      if (!on) return;
      const corner = (dx: number, dy: number) => (dark(x + dx, y) || dark(x, y + dy) ? 0 : SOFT);
      const [a, b, c, e] = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
      const arc = (r: number, dx: number, dy: number) => (r ? `a${r} ${r} 0 0 1 ${dx * r} ${dy * r}` : "");
      d += `M${x + a} ${y}H${x + 1 - b}${arc(b, 1, 1)}V${y + 1 - c}${arc(c, -1, 1)}H${x + e}${arc(e, -1, -1)}V${y + a}${arc(a, 1, -1)}Z`;
    }),
  );
  return d;
}

/** A QR code that a phone camera can read across a table. */
export function QrCode({ text, className }: { text: string; className?: string }) {
  let code;
  try {
    code = encode(text, { ecc: "M", boostEcc: true, border: 0 });
  } catch {
    return null; // Far too long for a code. The page shows the link in other ways too.
  }
  const side = code.size + QUIET * 2;
  return (
    <svg viewBox={`${-QUIET} ${-QUIET} ${side} ${side}`} role="img" aria-label={`QR code for ${text}`} className={className}>
      <rect x={-QUIET} y={-QUIET} width={side} height={side} rx="2.5" fill="#fff4e0" />
      <path d={shape(code.data)} fill="#330e13" />
    </svg>
  );
}
