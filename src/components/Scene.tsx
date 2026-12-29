import type { Theme } from "@/lib/options";
import { Fireworks } from "./Fireworks";
import { WishBox } from "./WishBox";

const STARS = Array.from({ length: 46 }, (_, i) => ({ x: (i * 197 + 31) % 800, y: (i * 83 + 17) % 230, r: 0.8 + (i % 3) * 0.5 }));
// Rooftops: x, height, width
const FAR = [[-10, 120, 90], [90, 150, 50], [150, 105, 90], [250, 165, 44], [300, 120, 80], [390, 150, 56], [456, 110, 84], [550, 170, 46], [604, 125, 80], [694, 155, 50], [750, 115, 70]];
const NEAR = [[0, 70, 70], [66, 100, 54], [118, 60, 80], [196, 86, 48], [242, 118, 40], [280, 62, 90], [368, 90, 60], [426, 56, 84], [508, 110, 46], [552, 72, 74], [624, 98, 52], [674, 60, 70], [742, 88, 58]];
const BULBS = Array.from({ length: 25 }, (_, i) => {
  const t = ((i % 5) + 0.5) / 5;
  return { x: Math.floor(i / 5) * 160 + t * 160, y: Math.round(16 + 4 * 34 * t * (1 - t)) };
});
const EMBERS = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 41 + 7) % 100}%`,
  animationDelay: `${-((i * 13) % 14)}s`,
  animationDuration: `${9 + (i % 5) * 2}s`,
  scale: `${0.5 + (i % 4) * 0.35}`,
}));

/** Night sky, fireworks and rooftops, with the box and its gifts in front. */
export function Scene({ theme, open, count, children }: { theme: Theme; open?: boolean; count?: number; children?: React.ReactNode }) {
  return (
    <div className="scene relative isolate -mx-5 overflow-hidden px-5 pt-16 sm:mx-0 sm:rounded-3xl">
      <svg viewBox="0 0 800 340" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 top-0 -z-20 h-80 w-full" aria-hidden="true">
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#ffeccb" className={i % 3 ? undefined : "twinkle"} style={{ animationDelay: `${i / 7}s` }} />
        ))}
      </svg>
      <Fireworks />
      <svg viewBox="0 0 800 340" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 top-0 -z-10 h-80 w-full" aria-hidden="true">
        {FAR.map(([x, h, w]) => (
          <path key={x} d={`M${x} 340v-${h}h${w}v${h}Z`} fill="#5a1c1e" opacity=".75" />
        ))}
        {NEAR.map(([x, h, w], i) => (
          <g key={x}>
            <rect x={x} y={340 - h} width={w} height={h} fill={i % 2 ? "#33100f" : "#2a0b0d"} />
            {Array.from({ length: 6 }, (_, n) => (
              <rect key={n} x={x + 8 + ((n * 17 + i * 5) % (w - 18))} y={340 - h + 10 + n * 9} width="5" height="6" fill="#ffc45c" opacity={(i + n) % 3 ? 0.8 : 0.15} className={(i + n) % 7 ? undefined : "twinkle"} />
            ))}
          </g>
        ))}
      </svg>
      <svg viewBox="0 0 800 70" preserveAspectRatio="xMidYMin slice" className="absolute inset-x-0 top-0 h-16 w-full" aria-hidden="true">
        <path d="M0 14q80 72 160 0q80 72 160 0q80 72 160 0q80 72 160 0q80 72 160 0" fill="none" stroke="#8a5a34" strokeWidth="1.5" />
        {BULBS.map((b, i) => (
          <g key={i} className="bulb" style={{ animationDelay: `${(i % 4) * 0.6}s` }}>
            <circle cx={b.x} cy={b.y + 6} r="13" fill="url(#a-glow)" />
            <ellipse cx={b.x} cy={b.y + 6} rx="3.6" ry="5" fill={i % 3 === 0 ? "#ff9a5c" : i % 3 === 1 ? "#ffe39a" : "#ffc04a"} />
          </g>
        ))}
      </svg>
      <div className="scene-floor absolute inset-x-0 bottom-0 top-80 -z-10" />
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        {EMBERS.map((e, i) => (
          <i key={i} className="ember" style={e} />
        ))}
      </div>
      <WishBox theme={theme} open={open} className="mx-auto w-60 sm:w-68" />
      <div className="relative mt-4 pb-8">
        {count !== undefined && (
          <p className="gift-count mx-auto mb-5 w-fit">
            {count === 0 ? "No gifts yet" : count === 1 ? "1 gift inside" : `${count} gifts inside`}
          </p>
        )}
        {children}
        <p className="mt-5 text-center text-mist motion-reduce:hidden">Tap the sky to launch a firework</p>
      </div>
    </div>
  );
}
