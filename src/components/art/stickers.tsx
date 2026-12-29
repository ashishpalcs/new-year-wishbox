import type { Sticker } from "@/lib/options";
import { beads, dots } from "./defs";

const turns = (count: number) => Array.from({ length: count }, (_, i) => (360 / count) * i);

/** A star with four long points, folded like foil. */
const Glint = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M0-21C1-7 7-1 19 0 7 1 1 7 0 21-1 7-7 1-19 0-7-1-1-7 0-21Z" fill="url(#a-gold)" />
    <path d="M0 0V-21C.5-14 2-9 5.2-5.6ZM0 0H19C12 .5 8 2 5.2 5.6ZM0 0V21C-.5 14-2 9-5.2 5.6ZM0 0H-19C-12-.5-8-2-5.2-5.6Z" fill="#8a4d08" opacity=".45" />
    <path d="M0 0V-21C-.5-14-2-9-5.2-5.6ZM0 0H-19C-12 .5-8 2-5.2 5.6Z" fill="#fff" opacity=".45" />
  </g>
);

const Flute = ({ x, tilt }: { x: number; tilt: number }) => (
  <g transform={`translate(${x} 28) rotate(${tilt})`}>
    <path d="M0 1V15" stroke="#d9962c" strokeWidth="1.8" />
    <path d="M-6 16.5Q0 12.5 6 16.5Z" fill="url(#a-gold)" />
    <path d="M-5.7-18H5.7C6.6-8 5 0 0 2.5-5 0-6.6-8-5.7-18Z" fill="#ffedcf" fillOpacity=".8" stroke="#d9962c" strokeWidth=".9" strokeLinejoin="round" />
    <path d="M-5.7-12H5.7C5.5-5 4 0 0 1.5-4 0-5.5-5-5.7-12Z" fill="url(#a-ball)" />
    <path d={dots([[-2, -3], [2, -6], [0, -9], [3, -10], [-3, -8]])} stroke="#fff8dd" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M-3.6-15.5Q-4-8-2.8-4" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity=".9" />
  </g>
);

/** The round golden face shared with the reactions. */
export const Face = () => (
  <>
    <circle cx="24" cy="24" r="21" fill="url(#a-face)" />
    <path d="M4 30A21 21 0 0 0 44 30C40 38 33 41.5 24 41.5S8 38 4 30Z" fill="#b64c0c" opacity=".35" />
    <path d="M10 14Q15 6.5 24 6" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".65" />
  </>
);

const Balloon = ({ x, y, size = 1, fill }: { x: number; y: number; size?: number; fill: string }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M-2 15.5 0 12 2 15.5Z" fill={fill} />
    <path d="M0-13C8-13 11-7 10.5-1 10 6 4 11.5 0 13.5-4 11.5-10 6-10.5-1-11-7-8-13 0-13Z" fill={fill} />
    <path d="M-7-3Q-7-8-3-10" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity=".75" />
  </g>
);

/** A laddoo: small golden grains pressed into a ball, with a sliver of pistachio. */
const Laddoo = ({ x, y, turn }: { x: number; y: number; turn: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`} strokeLinecap="round">
    <circle r="10" fill="url(#a-ball)" />
    <path d={dots([[-6, -3], [-1, -7], [4, -4], [7, 0], [-2, -1], [-5, 4], [2, 5]])} stroke="#ffe48e" strokeWidth="2" />
    <path d={dots([[-4, -5], [2, -2], [7, -4], [-8, 1], [4, 2], [-2, 7]])} stroke="#c45f0a" strokeWidth="1.7" />
    <path d="M-2-6.5 2-4.5" stroke="#4c8a34" strokeWidth="2.2" />
  </g>
);

export const STICKER_ART: Record<Sticker, React.ReactNode> = {
  sparkle: (
    <>
      <Glint x={21} y={25} size={1} />
      <Glint x={40} y={10} size={0.36} />
      <Glint x={41} y={40} size={0.26} />
    </>
  ),
  heart: (
    <>
      <path d="M24 44C13 34 3 27 3 16 3 8 8 4 14 4 19 4 22 7 24 11 26 7 29 4 34 4 40 4 45 8 45 16 45 27 35 34 24 44Z" fill="url(#a-red)" />
      <path d="M24 44C35 34 45 27 45 16 45 11 43 7.5 39.5 5.5 42 19 33 30 16.5 37.5Z" fill="#5a0c0c" opacity=".25" />
      <path d="M8 16Q8 9 14.5 8.5" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" fill="none" opacity=".8" />
      <circle cx="8.7" cy="21.5" r="1.5" fill="#fff" opacity=".7" />
    </>
  ),
  cheers: (
    <>
      <Flute x={13} tilt={17} />
      <Flute x={35} tilt={-17} />
      <path d="M24 1.5V7M15.5 3 18 7.5M32.5 3 30 7.5" stroke="#f0b942" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  diya: (
    <>
      <circle cx="24" cy="18" r="18" fill="url(#a-glow)" />
      <path d="M3 28Q24 20 45 28 42 44 24 44T3 28Z" fill="url(#a-clay)" />
      <path d="M3 28Q24 20 45 28 24 36 3 28Z" fill="#6a2410" />
      <path d="M8 28.3Q24 23.5 40 28.3 24 33.5 8 28.3Z" fill="#f0a02c" />
      <path d="M24 1.5C32 11 31.5 20 24 28.5 16.5 20 16 11 24 1.5Z" fill="#ff8a24" />
      <path d="M24 8C29 15 28.5 21.5 24 27.5 19.5 21.5 19 15 24 8Z" fill="#ffd04e" />
      <path d="M24 16C26.5 20 26.3 23.5 24 26.5 21.7 23.5 21.5 20 24 16Z" fill="#fffbe2" />
      <path d="M7.5 34Q24 42 40.5 34" stroke="#ffd98a" strokeWidth="2.2" strokeDasharray=".1 4" strokeLinecap="round" fill="none" />
    </>
  ),
  flower: (
    <g transform="translate(24 24)">
      <g fill="url(#a-rani)">{turns(8).map((a) => <path key={a} d="M0 0C-11-5-10-22 0-23 10-22 11-5 0 0" transform={`rotate(${a})`} />)}</g>
      <g fill="url(#a-blush)">{turns(8).map((a) => <path key={a} d="M0 0C-8-4-7-15 0-16 7-15 8-4 0 0" transform={`rotate(${a + 22})`} />)}</g>
      <circle r="6" fill="url(#a-ball)" />
      <circle r="4.2" fill="none" stroke="#fff0a8" strokeWidth="1.7" strokeDasharray={beads(4.2, 9)} strokeLinecap="round" />
    </g>
  ),
  sun: (
    <>
      <circle cx="24" cy="25" r="23" fill="url(#a-glow)" opacity=".8" />
      <g fill="url(#a-gold)">{[-78, -52, -26, 0, 26, 52, 78].map((a, i) => <path key={a} d={i % 2 ? "M21 13 24 2 27 13Z" : "M21.5 13 24 6 26.5 13Z"} transform={`rotate(${a} 24 30)`} />)}</g>
      <circle cx="24" cy="30" r="14" fill="url(#a-ball)" />
      <path d="M2.5 38.5Q12 28 24.5 36.5T45.5 37.5C44 44 35 47 24 47S4 44.5 2.5 38.5Z" fill="url(#a-green)" />
      <path d="M3.5 41Q14 32.5 25.5 39.5T44.5 40.5C41 45.5 33 47 24 47S7 45.5 3.5 41Z" fill="#17491f" opacity=".5" />
    </>
  ),
  moon: (
    <>
      <path d="M30 4C16 3 5 12 5 25S17 46 31 43C38 41 41 37 42 34 32 38 21 33 19 24S22 7 30 4Z" fill="url(#a-bloom)" />
      <path d="M9 32C13 40 22 44 31 43 38 41 41 37 42 34 31 41 16 41 9 32Z" fill="#a34c0a" opacity=".3" />
      <path d="M9.5 23Q12 26 15 23.5M11.5 30.5Q14 33.5 17.5 32" stroke="#7a3a0c" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      <circle cx="10.5" cy="28" r="2.1" fill="#e8603a" opacity=".5" />
      <path d="M34 6V17" stroke="#d9962c" />
      <path d="M34 15.5 36.3 20.3 41.5 21 37.7 24.6 38.6 29.8 34 27.3 29.4 29.8 30.3 24.6 26.5 21 31.7 20.3Z" fill="url(#a-gold)" stroke="#f3b93f" strokeWidth="1.2" strokeLinejoin="round" />
    </>
  ),
  rocket: (
    <>
      <circle cx="13" cy="36" r="12" fill="url(#a-glow)" />
      <g transform="rotate(40 24 24)">
        <path d="M29 20V51" stroke="#a5602c" strokeWidth="2" strokeLinecap="round" />
        <path d="M20 34H28Q29 40 24 48 19 40 20 34Z" fill="#ff8a24" />
        <path d="M21.8 34H26.2Q26.5 38 24 43 21.5 38 21.8 34Z" fill="#fff0a8" />
        <path d="M18 32H30L28.5 35.5H19.5Z" fill="#6b1420" />
        <rect x="17" y="9" width="14" height="23" rx="1.5" fill="url(#a-red)" />
        <path d="M17 13H31V17H17ZM17 25.5H31V29.5H17Z" fill="url(#a-gold)" />
        <path d="M24 18.3 25 20.3 27.3 20.6 25.7 22.2 26 24.4 24 23.3 22 24.4 22.3 22.2 20.7 20.6 23 20.3Z" fill="#ffd76a" />
        <path d="M27 9H31V32H27Z" fill="#4a0808" opacity=".28" />
        <path d="M14 10 24-5 34 10Q24 13 14 10Z" fill="url(#a-gold)" />
        <path d="M24-5 34 10Q30.5 11.2 27 11.4Z" fill="#8a4d08" opacity=".45" />
      </g>
      <path d={dots([[5, 31], [3, 40], [20, 45], [24, 40], [7, 25]])} stroke="#f29a2e" strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  lantern: (
    <>
      <circle cx="24" cy="25" r="23" fill="url(#a-glow)" opacity=".8" />
      <path d="M14 41C13 31 6 25 6 14 6 5 13 2 24 2S42 5 42 14C42 25 35 31 34 41Z" fill="url(#a-lamp)" />
      <path d="M17 2.7C10 12 15 28 19 42M31 2.7C38 12 33 28 29 42" stroke="#b5361a" strokeWidth=".9" opacity=".5" fill="none" />
      <path d="M10 13Q10.5 7 16 5.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".55" />
      <ellipse cx="24" cy="41" rx="10" ry="3" fill="#8f2413" />
      <path d="M24 29Q29 37 24 42 19 37 24 29Z" fill="#fffbe0" />
    </>
  ),
  kite: (
    <>
      <path d="M17 34.5Q8 32 8 38T17 44 28 45" stroke="#c2275f" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <path d="M4.5 34.5 11.5 38.5V34.5L4.5 38.5ZM17.5 41 22.5 47.5 24 43 16 45.5Z" fill="#ee8424" />
      <g transform="translate(27.5 19.5) rotate(30) scale(.95)">
        <path d="M0 18-5 26H5Z" fill="url(#a-red)" />
        <path d="M0-20.5 17.5 0 0 20.5-17.5 0Z" fill="url(#a-red)" />
        <path d="M0 20.5-17.5 0H-12L0 14 12 0H17.5ZM0-20.5 7-12.3Q0-7.5-7-12.3Z" fill="#ffc93f" />
        <circle r="5.6" fill="#fff4e0" />
        <circle r="2.7" fill="#d43326" />
        <path d="M0-20.5V20.5L-17.5 0Z" fill="#fff" opacity=".22" />
        <path d="M0-20.5V20.5M-17.5 0Q0-16 17.5 0" stroke="#5c2410" fill="none" />
      </g>
    </>
  ),
  chai: (
    <>
      <path d="M18.5 11Q14.5 7.5 18.5 4.5T18.5 1M29.5 11Q25.5 7.5 29.5 4.5T29.5 1" stroke="#e3bd8c" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <path d="M8.5 15 12.5 45Q24 48 35.5 45L39.5 15Q24 21 8.5 15Z" fill="#ffedcf" fillOpacity=".8" stroke="#d3a062" strokeWidth=".9" />
      <path d="M10.4 20H37.6L34.3 42.8Q24 45.3 13.7 42.8Z" fill="url(#a-chai)" />
      <ellipse cx="24" cy="20" rx="13.6" ry="2.7" fill="#f3cf9c" />
      <path d="M15.5 28Q17.8 25.5 20 28V44H16.8ZM22 28Q24 25.5 26 28V44.5H22ZM28 28Q30.2 25.5 32.5 28L31.2 44H28Z" fill="#fff1d6" opacity=".28" />
      <path d="M12.7 19 15.3 41" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" opacity=".85" />
      <ellipse cx="24" cy="15" rx="15.5" ry="3" fill="#ffd9a0" fillOpacity=".55" stroke="#d3a062" strokeWidth=".9" />
    </>
  ),
  laddoo: (
    <>
      <path d="M4 34.5Q24 28 44 34.5 24 41 4 34.5Z" fill="#7d450a" />
      <Laddoo x={14} y={27} turn={20} />
      <Laddoo x={34} y={27} turn={-60} />
      <Laddoo x={24} y={13} turn={0} />
      <path d="M2 34Q24 40 46 34 42 45 24 46T2 34Z" fill="url(#a-gold)" />
      <path d="M2.5 34.3Q24 40.3 45.5 34.3M7 39Q12 43 20 43.8" stroke="#fff0b8" strokeWidth="1.3" fill="none" />
    </>
  ),
  balloon: (
    <>
      <path d="M13 28Q17 38 23 47M34 25Q31 38 23 47M24 32Q24 40 23 47" stroke="#a8671a" strokeWidth="1" fill="none" />
      <Balloon x={12.5} y={17} size={0.9} fill="url(#a-gold)" />
      <Balloon x={35.5} y={14.5} size={0.95} fill="url(#a-rani)" />
      <Balloon x={24} y={19} size={1.08} fill="url(#a-red)" />
    </>
  ),
  hat: (
    <>
      <path d="M24 7 41 39Q24 48 7 39Z" fill="url(#a-rani)" />
      <path d="M20.5 13.5 32 22 35 28 17 20ZM13.5 27 37.5 33 40.5 38.5 10 33.5Z" fill="url(#a-gold)" />
      <path d="M24 7 41 39Q36 42 29 43Z" fill="#4a0820" opacity=".3" />
      <path d="M7.5 39.5Q24 48 40.5 39.5" stroke="#ffe08a" strokeWidth="5" strokeDasharray=".1 4.3" strokeLinecap="round" fill="none" />
      <circle cx="24" cy="7" r="4" fill="#ffd04e" stroke="#ffd04e" strokeWidth="3" strokeDasharray=".1 3" strokeLinecap="round" />
      <path d={dots([[6, 14], [41, 12], [12, 6], [38, 22], [5, 26]])} stroke="#ee6a3a" strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  smile: (
    <>
      <Face />
      <path d="M12 21Q15.5 15.5 19 21M29 21Q32.5 15.5 36 21" stroke="#5a2410" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <path d="M12.5 27H35.5Q34 39 24 39T12.5 27Z" fill="#7a1a14" />
      <path d="M14.5 27H33.5L32.8 30Q24 32 15.2 30Z" fill="#fff8e8" />
      <path d="M17 35.5Q24 31.5 31 35.5 28 39 24 39T17 35.5Z" fill="#f4705c" />
      <path d={dots([[9.5, 26.5], [38.5, 26.5]])} stroke="#ee6a57" strokeWidth="5" strokeLinecap="round" opacity=".45" />
    </>
  ),
};
