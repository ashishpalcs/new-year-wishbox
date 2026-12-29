import type { GiftType } from "@/lib/options";
import { around, beads, circles, dots, line, petals, polar } from "./defs";

/** A rose from the front: a ruffled ball with a swirl of petals. */
const Rose = ({ x, y, size, turn, fill, line }: { x: number; y: number; size: number; turn: number; fill: string; line: string }) => (
  <g transform={`translate(${x} ${y})rotate(${turn})scale(${size})`}>
    <circle r="6" fill={`url(#a-${fill})`} stroke={`url(#a-${fill})`} strokeWidth="8.5" strokeDasharray={beads(6, 5)} />
    <path d="M-7.5-2Q-7.5 6 0 7.5 7 6.5 8-1M-4.5 2Q-6-5 1-6 6.5-4.5 5 1 2 5-2 3-3.5-1 0-2.5 2.5-2 2 .5" stroke={line} strokeWidth="1.2" />
  </g>
);
/** Laddoos: golden balls with darker and lighter grains. */
const Laddoos = ({ at }: { at: number[][] }) => {
  const grains = (list: number[][]) => dots(at.flatMap(([x, y], i) => list.map(([dx, dy]) => (i % 2 ? [x - dx, y + dy] : [x + dx, y + dy]))));
  return (
    <>
      {at.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="11.5" fill="url(#a-ball)" />)}
      <path d={grains([[-7, -3], [-1, -8], [5, -4], [-2, -2], [3, 2], [-6, 3]])} stroke="#ffe48e" strokeWidth="2.2" />
      <path d={grains([[-4, -6], [2, -5], [8, -1], [-4, 1], [0, 5], [7, 4]])} stroke="#c45f0a" strokeWidth="1.9" />
    </>
  );
};

export const GIFT_ART: Record<GiftType, React.ReactNode> = {
  present: (
    <>
      <path d="M12 38h56v31q0 4-4 4H16q-4 0-4-4Z" fill="url(#a-red)" />
      <path d={dots([[19, 48], [27, 54], [19, 60], [27, 66], [53, 54], [61, 48], [53, 66], [61, 60]])} stroke="#ffd76a" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M50 38h18v31q0 4-4 4H50Z" fill="#5a0c0c" opacity=".3" />
      <path d="M34 38h12v35H34z" fill="url(#a-gold)" />
      <rect x="8" y="27" width="64" height="13" rx="3" fill="url(#a-red)" />
      <path d="M10 40h60v3.5H12Z" fill="#3a0707" opacity=".4" />
      <path d="M34 27h12v13H34z" fill="url(#a-gold)" />
      <path d="M36 25 22 36l1.5-6.5-6.5-1ZM44 25l14 11-1.5-6.5 6.5-1Z" fill="#c98a24" />
      <path d="M40 27C20 28 14 9 25 8s14 11 15 19Zm0 0c20 1 26-18 15-19S41 19 40 27Z" fill="url(#a-gold)" />
      <path d="M38 25C27 24 21 15 26 13s10 6 12 12Zm4 0c11-1 17-10 12-12s-10 6-12 12Z" fill="#8a4d08" opacity=".55" />
      <path d="M20.8 16.5Q21 12.3 25 11M59.2 16.5Q59 12.3 55 11" stroke="#fffbe6" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity=".8" />
      <ellipse cx="40" cy="25.5" rx="5.5" ry="4.5" fill="url(#a-bloom)" />
      <path d="M12.5 30.5h16" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".5" />
    </>
  ),
  lantern: (
    <>
      <circle className="art-glow" cx="40" cy="42" r="38" fill="url(#a-glow)" />
      <circle cx="40" cy="7.5" r="4.5" fill="none" stroke="#e2a231" strokeWidth="2.2" />
      <path d="M26 24H54L58 60H22Z" fill="url(#a-lamp)" />
      <circle cx="40" cy="47" r="15" fill="url(#a-glow)" />
      <path d="M40 34C46 42 46 48 40 54 34 48 34 42 40 34Z" fill="#fffbe0" />
      <path d="M26 24 22 60M35.3 24 34 60M44.7 24 46 60M54 24 58 60" stroke="#b5771a" strokeWidth="2.2" />
      <path d="M26 24V31Q30.5 25.5 35 31 40 25.5 45 31 49.5 25.5 54 31V24Z" fill="#c98a24" />
      <path d="M27 21Q28 12 40 10.5 52 12 53 21Z" fill="url(#a-gold)" />
      <rect x="22" y="19.5" width="36" height="5.5" rx="2.5" fill="url(#a-foil)" />
      <rect x="18" y="58" width="44" height="6" rx="2.5" fill="url(#a-foil)" />
      <path d="M23 64H57Q54 71 46 72L40 78 34 72Q26 71 23 64Z" fill="url(#a-gold)" />
      <path d="M31 19Q32 14.5 38 13.5" stroke="#fffbe6" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity=".85" />
    </>
  ),
  sparkler: (
    <>
      <path d="M15 78 46 32" stroke="#c99a55" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M28.5 58 46 32" stroke="url(#a-wood)" strokeWidth="5" strokeLinecap="round" />
      <circle className="art-glow" cx="47" cy="31" r="31" fill="url(#a-glow)" />
      <g className="art-spin">
        <path d={petals(47, 31, 4, 17, 16, 0.02, false, 1 / 32, 33 / 32)} fill="#ff9d33" />
        <path d={petals(47, 31, 4, 23, 8, 0.013, false, 1 / 16, 17 / 16)} fill="#ffcf5e" />
        <path d={petals(47, 31, 4, 30, 8, 0.012)} fill="#fff0b8" />
        <path d={dots(Array.from({ length: 16 }, (_, i) => polar(47, 31, i % 2 ? 21.5 : 27.5, (i + 0.5) / 16)))} stroke="#ffd76a" strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <circle cx="47" cy="31" r="5.5" fill="#fffdf0" />
    </>
  ),
  star: (
    <>
      <circle className="art-glow" cx="40" cy="41" r="39" fill="url(#a-glow)" />
      <path d="m40 6 10 21 23 3-17 16 4 23-20-11-20 11 4-23L7 30l23-3Z" fill="url(#a-gold)" stroke="#f6c453" strokeWidth="3" strokeLinejoin="round" />
      <path d="M40 41V6l10 21ZM40 41l33-11-17 16ZM40 41l20 28-20-11ZM40 41 20 69l4-23ZM40 41 7 30l23-3Z" fill="#8a4d08" opacity=".3" />
      <path d="M40 41V6L30 27ZM40 41 7 30l17 16Z" fill="#fff" opacity=".35" />
      <path d="M68 8q.8 5 5.5 6-4.7 1-5.5 6-.8-5-5.5-6 4.7-1 5.5-6ZM11 56q.6 4 4.5 5-3.9 1-4.5 5-.6-4-4.5-5 3.9-1 4.5-5Z" fill="#fff0b8" />
    </>
  ),
  sweets: (
    <g strokeLinecap="round">
      <Laddoos at={[[21, 33], [59, 33], [40, 36], [30.5, 17], [49.5, 17]]} />
      <path d="M29 9 33 12M47 12l4-3M19 26l4 1M57 27l4-2" stroke="#4c8a34" strokeWidth="2.4" />
      <path d="M12 44 26 38 32 47 18 54Z" fill="url(#a-green)" />
      <path d="M48 47 54 38 68 44 62 54Z" fill="url(#a-rose)" />
      <path d="M40 38 52 47 40 56 28 47Z" fill="url(#a-cream)" />
      <path d="M40 43.5 45 47 40 50.5 35 47Z" fill="#f6c453" />
      <path d="M4 48Q40 58 76 48 70 68 40 70T4 48Z" fill="url(#a-gold)" />
      <path d="M8 54Q40 64 72 54" stroke="#a8570c" strokeWidth="2" strokeDasharray=".1 4.8" fill="none" />
      <path d="M26 69.5H54L58 76H22Z" fill="url(#a-gold)" />
      <path d="M11 58Q16 64 26 66" stroke="#fff" strokeWidth="2" fill="none" opacity=".65" />
    </g>
  ),
  clock: (
    <>
      <path d="m23 66-5 9M57 66l5 9" stroke="url(#a-wood)" strokeWidth="5" strokeLinecap="round" />
      <path d="M31 9Q40 1 49 9" stroke="#e2a231" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <path d="M8 21a10 10 0 0 1 17-10ZM72 21a10 10 0 0 0-17-10Z" fill="url(#a-gold)" />
      <circle cx="40" cy="42" r="30" fill="url(#a-gold)" />
      <circle cx="40" cy="42" r="24.5" fill="#8a4d08" />
      <circle cx="40" cy="42" r="23" fill="url(#a-pearl)" />
      <path d={around(12, (t, i) => line("l", [polar(40, 42, 20, t), polar(40, 42, i % 3 ? 18 : 16, t)]))} stroke="#5a1606" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M40 42 38.8 30.5" stroke="#4a1019" strokeWidth="3.5" strokeLinecap="round" />
      <path className="art-tick" d="M40 42 40.1 25" stroke="#c22d20" strokeWidth="2" strokeLinecap="round" />
      <circle cx="40" cy="42" r="2.7" fill="#4a1019" />
      <path d="M15 34Q20 20 34 17" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity=".75" />
    </>
  ),
  bouquet: (
    <>
      <path d="M7 36 15 12 28 15 40 4 52 15 65 12 73 36 40 60Z" fill="#dcb67c" />
      <path d="M12 33Q4 24 11 15 19 22 18 32ZM68 33Q76 24 69 15 61 22 62 32ZM36 16Q35 6 43 2 48 10 44 18Z" fill="url(#a-green)" />
      <g fill="none" strokeLinecap="round">
        <path d={dots([[31, 7], [26, 9.5], [52, 7], [56, 10], [31, 32], [49, 32]])} stroke="#fff4dc" strokeWidth="3.4" />
        <Rose x={29} y={19} size={0.9} turn={20} fill="gold" line="#a86510" />
        <Rose x={51} y={19} size={0.9} turn={-60} fill="petal" line="#a5332c" />
        <Rose x={21} y={34} size={1} turn={100} fill="rani" line="#7d103b" />
        <Rose x={59} y={34} size={1} turn={-20} fill="blush" line="#b8506c" />
        <Rose x={40} y={37} size={1.2} turn={0} fill="red" line="#7c120f" />
      </g>
      <path d="M73 36Q56 42 40 54L33 77H48Z" fill="#e2c08c" />
      <path d="M7 36Q26 42 45 57L47 77H32Z" fill="url(#a-cream)" />
      <path d="M7 36Q26 42 45 57" stroke="#e2a231" strokeWidth="1.4" fill="none" />
      <path d="M40 66C29 57 22 61 23.5 68S33 72 40 66 57 74 56.5 68 51 57 40 66ZM38 66 31 79 36 77 38.5 80 41 67Z" fill="url(#a-red)" />
      <circle cx="40" cy="66" r="3.2" fill="#a01d18" />
    </>
  ),
  envelope: (
    <>
      <rect x="5" y="17" width="70" height="50" rx="4" fill="url(#a-cream)" />
      <path d="M7 65 34 41M73 65 46 41" stroke="#c0925a" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M11 62H69" stroke="#e2a231" strokeWidth="1.6" strokeDasharray=".1 4" strokeLinecap="round" />
      <path d="M6 20Q6 17 9 17H71Q74 17 74 20L44 45Q40 48 36 45Z" fill="#b98d50" opacity=".45" />
      <path d="M6 19Q6 16 9 16H71Q74 16 74 19L44 43Q40 46 36 43Z" fill="url(#a-cream)" />
      <path d="M11.5 20H68.5L42 41Q40 42.5 38 41Z" fill="none" stroke="#e2a231" strokeWidth="1.2" strokeLinejoin="round" />
      <path d={circles([[40, 45]], 9.5)} fill="url(#a-red)" stroke="#c22d20" strokeWidth="3" strokeDasharray={beads(9.5, 14)} strokeLinecap="round" />
      <circle cx="40" cy="45" r="7.8" fill="none" stroke="#7c120f" strokeWidth=".9" opacity=".6" />
      <path d="M40 50.5C32 45 34.5 39.5 38 40.5Q40 41.5 40 43 40 41.5 42 40.5C45.5 39.5 48 45 40 50.5Z" fill="#ffd2b8" />
    </>
  ),
  chai: (
    <>
      <path className="art-glow" d="M28 21Q22 15 28 10T29 2M41 20Q35 14 41 9T42 2M54 21Q48 15 54 10T55 2" stroke="#f0d2a6" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M12 30H68C67 52 62 66 57 75Q40 80 23 75C18 66 13 52 12 30Z" fill="url(#a-clay)" />
      <path d="M54 32H68C67 52 62 66 57 75Q51 77 44 77.5C52 64 55 48 54 32Z" fill="#5a1a0a" opacity=".3" />
      <ellipse cx="40" cy="30" rx="29" ry="7.5" fill="#f2ab74" />
      <ellipse cx="40" cy="30.5" rx="25" ry="5.6" fill="#6b2f10" />
      <ellipse cx="40" cy="32" rx="22.5" ry="4" fill="#d99a5c" />
      <path d="M28 32Q34 29.5 40 32T52 32" stroke="#f6d3a2" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      <path d="M14.8 45Q40 54 65.2 45M18.2 60Q40 67.5 61.8 60" stroke="#fff1d6" strokeWidth="1.5" fill="none" />
      <path d="M17 52.5Q40 61 63 52.5" stroke="#fff1d6" strokeWidth="4" strokeDasharray=".1 6.9" strokeLinecap="round" fill="none" />
      <path d="M17 52.5Q40 61 63 52.5" stroke="#d43326" strokeWidth="1.7" strokeDasharray=".1 6.9" strokeLinecap="round" fill="none" />
      <path d="M17 38Q17.5 42 18 44" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".5" />
    </>
  ),
  cake: (
    <>
      <circle className="art-glow" cx="40" cy="14" r="14" fill="url(#a-glow)" />
      <ellipse cx="40" cy="69" rx="37" ry="9" fill="url(#a-gold)" />
      <ellipse cx="40" cy="67.5" rx="32" ry="7" fill="#8a4d08" opacity=".6" />
      <path d="M36.5 18H43.5V37H36.5Z" fill="url(#a-cream)" />
      <path d="M36.5 23 43.5 19.5V23.5L36.5 27ZM36.5 31 43.5 27.5V31.5L36.5 35Z" fill="#d43326" />
      <path d="M40 2.5C45 9 45 13 40 17.5 35 13 35 9 40 2.5Z" fill="#ff8f28" />
      <path d="M40 8C42.5 11.5 42.5 14 40 16.5 37.5 14 37.5 11.5 40 8Z" fill="#fff6c8" />
      <path d="M12 40V64Q40 75 68 64V40Z" fill="url(#a-wood)" />
      <path d="M12 52Q40 62 68 52V57.5Q40 68 12 57.5Z" fill="url(#a-rose)" />
      <path d="M12 40C12 30 68 30 68 40V47C68 52 61 52 61 47 61 57 52 57 52 50 52 60 43 60 43 51 43 57 34 57 34 50 34 60 25 60 25 49 25 55 18 54 18 48 18 51 12 51 12 47Z" fill="url(#a-cream)" />
      <ellipse cx="40" cy="39" rx="28" ry="6.5" fill="#fffaf0" />
      <path d={dots([[34, 36.5], [47, 36.5], [40, 43], [35, 42], [46, 42]])} stroke="#f0b942" strokeWidth="1.8" strokeLinecap="round" />
      {[19, 61, 28, 52].map((x, i) => <circle key={x} cx={x} cy={i < 2 ? 36.5 : 40.5} r="4.6" fill="url(#a-red)" />)}
      <path d={dots([[17.5, 35], [59.5, 35], [26.5, 39], [50.5, 39]])} stroke="#fff" strokeWidth="1.7" strokeLinecap="round" opacity=".85" />
    </>
  ),
  teddy: (
    <>
      <circle cx="20" cy="15" r="9.5" fill="url(#a-fur)" />
      <circle cx="60" cy="15" r="9.5" fill="url(#a-fur)" />
      <path d={dots([[19.5, 15.5], [60.5, 15.5]])} stroke="#f3c79a" strokeWidth="9.5" strokeLinecap="round" />
      <ellipse cx="40" cy="58" rx="21" ry="20" fill="url(#a-fur)" />
      <ellipse cx="18" cy="69" rx="11" ry="9" fill="url(#a-fur)" />
      <ellipse cx="62" cy="69" rx="11" ry="9" fill="url(#a-fur)" />
      <path d={dots([[16, 69], [64, 69]])} stroke="#f3c79a" strokeWidth="9" strokeLinecap="round" />
      <ellipse cx="40" cy="26" rx="24" ry="21" fill="url(#a-fur)" />
      <ellipse cx="40" cy="34" rx="11.5" ry="9" fill="#fbe3c2" />
      <path d="M36 29.5Q40 27.5 44 29.5 43 33.5 40 34 37 33.5 36 29.5Z" fill="#4a210c" />
      <path d="M40 34V36.5M34.5 36Q37 40 40 36.5 43 40 45.5 36" stroke="#4a210c" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      <path d={dots([[29, 24], [51, 24]])} stroke="#3a1608" strokeWidth="5.5" strokeLinecap="round" />
      <path d={dots([[28, 23], [50, 23]])} stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      <path d={dots([[23.5, 31], [56.5, 31]])} stroke="#ee6a57" strokeWidth="6" strokeLinecap="round" opacity=".4" />
      <path d="M40 75C24 63 24 51 32 50 37 49.5 39.5 52 40 55 40.5 52 43 49.5 48 50 56 51 56 63 40 75Z" fill="url(#a-red)" />
      <path d="M29.5 58Q29 53.5 33 53" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" fill="none" opacity=".75" />
      <ellipse cx="22" cy="57" rx="7" ry="9.5" fill="url(#a-fur)" transform="rotate(-38 22 57)" />
      <ellipse cx="58" cy="57" rx="7" ry="9.5" fill="url(#a-fur)" transform="rotate(38 58 57)" />
    </>
  ),
  kite: (
    <>
      <path d="M44 31C36 58 28 52 18 65" stroke="#ffe0a0" strokeWidth="1.2" fill="none" />
      <path d="M58 58Q68 59 65 66T72 77" stroke="#e8718a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M61 63.5 70 67.5V62L60.5 67.5ZM64 74 73 74.5 70 69.5 66.5 77.5Z" fill="#ee8424" />
      <g transform="translate(44 31)rotate(-27)scale(.93)">
        <path d="M0 29-8 40H8Z" fill="url(#a-rani)" />
        <path d="M0-33 29 0 0 32-29 0Z" fill="url(#a-red)" />
        <path d="M0 32-29 0H-20L0 22 20 0H29ZM0-33 11.5-20Q0-12-11.5-20Z" fill="url(#a-gold)" />
        <circle r="9.5" fill="#fff4e0" />
        <circle r="4.8" fill="url(#a-rani)" />
        <path d="M0-33V32L-29 0Z" fill="#fff" opacity=".2" />
        <path d="M0-33V32M-29 0Q0-26 29 0" stroke="#5c2410" strokeWidth="1.5" fill="none" />
      </g>
      <g transform="translate(16 66)rotate(-24)">
        <rect x="-15" y="-1.5" width="30" height="3" rx="1.5" fill="url(#a-foil)" />
        <rect x="-8" y="-6" width="16" height="12" fill="url(#a-rose)" />
        <path d="M-5-6V6M-2-6V6M1-6V6M4-6V6" stroke="#973052" strokeWidth=".8" opacity=".6" />
        <path d="M-10.5-9H-7V9H-10.5ZM7-9H10.5V9H7Z" fill="url(#a-gold)" />
      </g>
    </>
  ),
};
