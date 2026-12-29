import type { Theme } from "@/lib/options";
import { WishBox } from "./WishBox";

const STARS = Array.from({ length: 42 }, (_, i) => ({
  x: (i * 197 + 31) % 800,
  y: (i * 83 + 17) % 230,
  r: 1 + (i % 3) * 0.6,
}));
// Rooftops: x, height, width
const ROOFS = [
  [0, 70, 70], [66, 110, 54], [118, 60, 80], [196, 90, 48], [242, 130, 40], [280, 66, 90], [368, 96, 60],
  [426, 58, 84], [508, 120, 46], [552, 76, 74], [624, 104, 52], [674, 62, 70], [742, 92, 58],
];

/** Night sky and rooftops, with the box and its gifts in front. */
export function Scene({ theme, open, children }: { theme: Theme; open?: boolean; children?: React.ReactNode }) {
  return (
    <div className="relative isolate -mx-5 overflow-hidden px-5 pt-14 sm:mx-0 sm:rounded-3xl">
      <svg viewBox="0 0 800 340" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 top-0 -z-10 h-64 w-full sm:h-72" aria-hidden="true">
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff6e3" className={i % 4 ? undefined : "twinkle"} style={{ animationDelay: `${i / 7}s` }} />
        ))}
        {ROOFS.map(([x, h, w], i) => (
          <g key={x}>
            <rect x={x} y={340 - h} width={w} height={h} fill={i % 2 ? "#2c3478" : "#262d6c"} />
            {[0, 1, 2].map((n) => (
              <rect key={n} x={x + 10 + ((n * 17 + i * 5) % (w - 20))} y={340 - h + 14 + n * 16} width="6" height="8" fill="#ffc857" opacity={(i + n) % 3 ? 0.75 : 0.15} />
            ))}
          </g>
        ))}
      </svg>
      <div className="absolute inset-x-0 bottom-0 top-64 -z-10 border-t-4 border-line bg-[#1b2258] sm:top-72" />
      <WishBox theme={theme} open={open} className="mx-auto w-64 sm:w-72" />
      <div className="relative -mt-6 pb-7">{children}</div>
    </div>
  );
}
