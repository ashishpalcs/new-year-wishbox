import type { Theme } from "@/lib/options";
import { Fireworks } from "./Fireworks";
import { WishBox } from "./WishBox";

const STARS = Array.from({ length: 34 }, (_, i) => ({ x: (i * 197 + 31) % 800, y: (i * 83 + 17) % 230, r: 0.8 + (i % 3) * 0.5 }));
// Rooftops: x, height, width
const NEAR = [[0, 70, 70], [66, 100, 54], [118, 60, 80], [196, 86, 48], [242, 118, 40], [280, 62, 90], [368, 90, 60], [426, 56, 84], [508, 110, 46], [552, 72, 74], [624, 98, 52], [674, 60, 70], [742, 88, 58]];
const EMBERS = Array.from({ length: 7 }, (_, i) => ({
  left: `${(i * 41 + 7) % 100}%`,
  animationDelay: `${-((i * 13) % 14)}s`,
  animationDuration: `${9 + (i % 5) * 2}s`,
  scale: `${0.5 + (i % 4) * 0.35}`,
}));

/** Night sky, fireworks and rooftops, with the box and its gifts in front. */
export function Scene({ theme, open, count, children }: { theme: Theme; open?: boolean; count?: number; children?: React.ReactNode }) {
  return (
    <div className="scene relative isolate left-1/2 w-screen -translate-x-1/2 overflow-x-clip px-5 pt-14">
      <svg viewBox="0 0 800 340" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 top-0 -z-20 h-80 w-full" aria-hidden="true">
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#ffeccb" className={i % 3 ? undefined : "twinkle"} style={{ animationDelay: `${i / 7}s` }} />
        ))}
      </svg>
      <Fireworks />
      <svg viewBox="0 0 800 340" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 top-0 -z-10 scene-city h-80 w-full" aria-hidden="true">
        {NEAR.map(([x, h, w], i) => (
          <g key={x}>
            <rect x={x} y={340 - h} width={w} height={h} fill="#1a0608" />
            {Array.from({ length: 3 }, (_, n) => (
              <rect key={n} x={x + 8 + ((n * 17 + i * 5) % (w - 18))} y={340 - h + 12 + n * 16} width="4" height="5" fill="#ffc45c" opacity={(i + n) % 3 ? 0.8 : 0.15} className={(i + n) % 7 ? undefined : "twinkle"} />
            ))}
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
      <div className="relative mt-6 pb-6">
        {count !== undefined && (
          <p className="gift-count mx-auto mb-5 w-fit">
            {count === 0 ? "No gifts yet" : count === 1 ? "1 gift inside" : `${count} gifts inside`}
          </p>
        )}
        {children}
        <p className="mt-5 text-center text-mist motion-reduce:hidden">Tap the sky</p>
      </div>
    </div>
  );
}
