import type { Look } from "@/lib/options";
import { Fireworks } from "./Fireworks";
import { WishBox } from "./WishBox";

type Size = "big" | "small";

/**
 * Fixed places for sixty lanterns, found by trying: any first few of them look balanced, and none touches the box.
 * Each is "x y". y counts units (--u) from the top of the scene. x is a percentage: of half the sky above the box, or, further down, of the way from the box to the edge.
 */
const PLACES: Record<Size, { beside: number; spots: string }> = {
  big: { beside: 146, spots: "-56 66,42 40,78 176,-10 24,-70 214,5 129,59 112,54 250,-56 146,-37 125,-29 271,-12 78,80 58,24 86,-85 99,-86 45,91 125,12 49,-30 46,30 122,8 292,-59 108,-55 24,-15 114,-28 179,54 72,65 23,16 215,-34 93,95 28,-100 72,99 89,-100 22,6 96,9 19,-77 125,-31 17,79 95,30 62,-13 49,-77 14,42 91,32 14,-100 120,-33 240,-77 72,-31 70,-70 45,61 51,8 74,99 50,16 112,-48 91,67 78,-70 92,-52 128,86 13,-44 47,45 128,96 149" },
  small: { beside: 60, spots: "-52 98,56 84,34 30,-38 24,22 142,-8 146,-94 152,-66 48,99 130,-14 45,88 40,-96 61,98 170,60 42,8 35,8 105,-90 28,8 175,-33 174,55 115,8 72,-8 119,-95 119,99 101,-56 22,-8 78,-9 18,100 67,71 24,-48 134,54 17,66 148,100 14,-45 45,-98 88,-30 44,-73 13,-45 70,51 175,48 62,16 13,-72 175,-48 156,47 45,-81 49,22 121,-26 14,83 14,21 44,-8 97,72 44,85 115,-8 165,40 160,100 148,38 101,50 131,90 86,-3 45,-100 43" },
};
// Which layer each lantern hangs on: 0 near, 1 between, 2 far.
const DEPTHS = "0102120122";
const TINTS = ["", "", "red", "", "rose", "", ""];

/** One glowing paper lantern for each gift, up to sixty. */
export function Lanterns({ count, size = "big" }: { count: number; size?: Size }) {
  const { beside, spots } = PLACES[size];
  const all = spots.split(",").slice(0, count).map((spot, i) => {
    const [x, y] = spot.split(" ").map(Number);
    const part = x / 100;
    const gap = y < beside ? 0 : Math.sign(x) - part;
    return { depth: DEPTHS[i % 10], tint: TINTS[i % 7], left: `calc(50% + var(--r) * ${part} + var(--half) * ${+gap.toFixed(2)})`, top: `calc(${y} * var(--u))` };
  });
  return (
    <div className="lanterns scene-art" aria-hidden="true">
      {["2", "1", "0"].map((depth) => (
        <div key={depth} className="lantern-layer" data-depth={depth}>
          {all.map((l) => l.depth === depth && <i key={l.left + l.top} className="lantern" data-tint={l.tint || undefined} style={{ left: l.left, top: l.top }} />)}
        </div>
      ))}
    </div>
  );
}

/** Night sky, rooftops and the wish box, with one lantern in the sky for each gift. */
export function Scene({ look, name, open, lights, size = "big", hint = false, children }: { look: Look; name?: string; open?: boolean; lights?: number; size?: Size; hint?: boolean; children?: React.ReactNode }) {
  return (
    <div className="scene" data-size={size} data-lights={lights === undefined ? undefined : ""}>
      <div className="scene-art scene-stars" />
      <div className="scene-art scene-glow" />
      <Fireworks auto={hint} />
      <div className="scene-art scene-city" />
      <div className="scene-art scene-floor" />
      {!!lights && <Lanterns count={lights} size={size} />}
      <WishBox look={look} name={name} open={open} className="scene-box" />
      <div className="relative">
        {children}
        {hint && <p className="mt-3 text-center text-mist motion-reduce:hidden">Tap the sky for fireworks</p>}
      </div>
    </div>
  );
}
