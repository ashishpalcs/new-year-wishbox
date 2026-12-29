import type { Reaction } from "@/lib/options";
import { dots } from "./defs";
import { Face } from "./stickers";

const line = { fill: "none", stroke: "#5a2410", strokeWidth: 2.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const skin = { fill: "url(#a-face)", stroke: "#b5601a", strokeWidth: 0.8, strokeLinejoin: "round" } as const;
const Cheeks = () => <path d={dots([[9.5, 28], [38.5, 28]])} stroke="#ee6a57" strokeWidth="6" strokeLinecap="round" opacity=".4" />;
const Heart = ({ x, y, size, turn = 0 }: { x: number; y: number; size: number; turn?: number }) => (
  <g transform={`translate(${x} ${y})rotate(${turn})scale(${size})`}>
    <path d="M0 8.5C-6 3.5-9.5 0-9.5-4.5-9.5-8-7-10-4.5-10-2.5-10-.8-8.8 0-7 .8-8.8 2.5-10 4.5-10 7-10 9.5-8 9.5-4.5 9.5 0 6 3.5 0 8.5Z" fill="url(#a-red)" />
    <path d="M-6.5-4.5Q-6.5-7-4-7.3" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity=".8" />
  </g>
);

/** What an owner sends back for a wish. All of them share one golden face. */
export const REACTION_ART: Record<Reaction, React.ReactNode> = {
  love: (
    <>
      <Face />
      <Cheeks />
      <path d="M14 30H34Q33 40 24 40T14 30Z" fill="#7a1a14" />
      <path d="M17.5 37.5Q24 33.5 30.5 37.5 28 40 24 40T17.5 37.5Z" fill="#f4705c" />
      <Heart x={14} y={19.5} size={0.86} turn={-10} />
      <Heart x={34} y={19.5} size={0.86} turn={10} />
    </>
  ),
  laugh: (
    <g transform="rotate(-10 24 24)">
      <Face />
      <Cheeks />
      <path d="M10.5 14.5 18 19 10.5 22.5M37.5 14.5 30 19 37.5 22.5" {...line} />
      <path d="M11 26.5H37Q36 40.5 24 40.5T11 26.5Z" fill="#7a1a14" />
      <path d="M13.2 26.5H34.8L34 30Q24 32 14 30Z" fill="#fff8e8" />
      <path d="M16 37Q24 32 32 37 29 40.5 24 40.5T16 37Z" fill="#f4705c" />
    </g>
  ),
  tears: (
    <>
      <Face />
      <Cheeks />
      <path d="M9.5 21Q14 14.5 18.5 21M29.5 21Q34 14.5 38.5 21" {...line} />
      <path d="M15 31.5Q24 41 33 31.5" {...line} />
      {[9.5, 38.5].map((x) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path d="M0 22.5C4 28.5 5 31.5 5 34A5 5 0 0 1-5 34C-5 31.5-4 28.5 0 22.5Z" fill="#fff6da" stroke="#e08f2a" />
          <path d="M-2.4 34Q-2 36.3 0 36.9" stroke="#f0b942" strokeWidth="1.3" strokeLinecap="round" fill="none" />
        </g>
      ))}
    </>
  ),
  thanks: (
    <>
      <g transform="translate(4.3 -1.5)scale(.82)">
        <Face />
        <Cheeks />
        <path d="M10 20Q14 24.5 18 20M30 20Q34 24.5 38 20" {...line} />
        <path d="M19 28.5Q24 32.5 29 28.5" {...line} strokeWidth="2.2" />
      </g>
      <path d="M23.7 25Q20.5 26 19 33 18 37 12 40L18 48H23.7ZM24.3 25Q27.5 26 29 33 30 37 36 40L30 48H24.3Z" {...skin} />
      <path d="M21.6 29.5Q21 35 18.5 38.5M26.4 29.5Q27 35 29.5 38.5" stroke="#b5601a" strokeWidth=".9" strokeLinecap="round" fill="none" opacity=".7" />
      <path d="M1 48Q4 39.5 14 37L21 48ZM47 48Q44 39.5 34 37L27 48Z" fill="url(#a-red)" />
      <path d="M13 37.5 19.8 48M35 37.5 28.2 48" stroke="#ffd76a" strokeWidth="2.4" />
    </>
  ),
  hug: (
    <>
      <Face />
      <Cheeks />
      <path d="M10 17.5Q14 11.5 18 17.5M30 17.5Q34 11.5 38 17.5" {...line} />
      <path d="M17.5 23.5Q24 29.5 30.5 23.5" {...line} />
      <Heart x={24} y={37} size={1.05} />
      {["#b5601a", "url(#a-face)"].map((color, i) => (
        <path key={color} d="M5.5 32Q4.5 44 18 42M42.5 32Q43.5 44 30 38.5" stroke={color} strokeWidth={i ? 7 : 8.6} strokeLinecap="round" fill="none" />
      ))}
      <path d="M17.5 40.5 20 40.3M18 43 20.5 42.8M28 38.5 30.2 39.2M27.5 41 29.7 41.5" stroke="#b5601a" strokeWidth="1" strokeLinecap="round" />
    </>
  ),
  party: (
    <>
      <g transform="translate(1 7)scale(.85)">
        <Face />
        <Cheeks />
        <path d="M10 21.5Q14 15.5 18 21.5M28 21.5Q32 15.5 36 21.5" {...line} />
      </g>
      <path d="M31.5 2 38.5 15.5Q29 19.5 20 14.5Z" fill="url(#a-rani)" />
      <path d="M28.3 5.5 34.3 7.5 35.8 10.4 25.4 8.5ZM23.5 10 37.5 13.5 38.5 15.5 36.5 16.3 21.5 12.5Z" fill="#ffc93f" />
      <circle cx="31.5" cy="3.4" r="2.4" fill="#ffd76a" />
      <path d="M20 34.5 24 32 45 26V34L25 37.5Z" fill="url(#a-red)" />
      <path d="M29 30.6 33 29.5V36.1L29 36.8ZM37.5 28.2 41 27.2V34.7L37.5 35.3Z" fill="#ffc93f" />
      <ellipse cx="45" cy="30" rx="2" ry="4" fill="#7c120f" />
      <path d={dots([[6, 8], [14, 3.5], [44, 9], [45.5, 19], [3, 18]])} stroke="#ee8424" strokeWidth="2.6" strokeLinecap="round" />
      <path d={dots([[10, 13], [42, 4], [46, 41], [39, 45], [20, 7]])} stroke="#e2497a" strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
};
