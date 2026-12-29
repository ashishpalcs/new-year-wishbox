"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { music } from "@/lib/music";
import { recall, remember } from "@/lib/phone";

const FORTUNES = [
  "An old friend will call at exactly the right moment.",
  "Something you nearly gave up on will finally work.",
  "You will laugh until your stomach hurts, more than once.",
  "A small habit will quietly change your whole year.",
  "Good food and better company are heading your way.",
  "You will find money in a pocket you forgot about.",
  "A trip you did not plan will become your favourite memory.",
  "Someone is proud of you. This year they will say it.",
  "Your next good idea will arrive in the shower.",
  "A door you thought was closed was only stuck.",
  "You will be braver than you expect, and it will suit you.",
  "The best photo of you has not been taken yet.",
  "Someone will save the last piece of cake for you.",
  "Your new favourite song is one you have not heard yet.",
  "You will be the reason someone smiles this week.",
  "A quiet evening will turn into a story you tell for years.",
  "Your next cup of tea will be exactly right.",
  "Someone far away is thinking of you right now.",
  "You will finally find that one missing sock.",
  "A child will ask you a question that makes your day.",
  "The next long queue will move faster than you think.",
  "You will cook something so good that the whole table goes quiet.",
  "A window seat is waiting for you.",
  "A dog you have never met will like you at once.",
  "Your phone battery will last just long enough.",
  "Someone still remembers a kind thing you have forgotten.",
  "You will plan to only watch, and then you will dance.",
  "A message you send today will make somebody's evening.",
  "The rain will wait until you are home.",
  "You will learn one new thing and show it to everyone.",
  "A plate you share will come back fuller.",
  "The seat next to you will be taken by good company.",
];
// Shares no factor with the number of lines, so none comes back before all have been seen.
const STEP = 11;

/* The cookie that this phone has cracked: on which day, and with which line. */
type Cracked = { day: number; line: number };
let cracked: Cracked | null | undefined;
const listeners = new Set<() => void>();

const today = () => {
  const now = new Date();
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);
};
/** The line of today, or -1 while today's cookie is whole. */
function readLine() {
  cracked ??= recall<Cracked>("fortune");
  return cracked?.day === today() && FORTUNES[cracked.line] ? cracked.line : -1;
}
function crack() {
  const day = today();
  const last = cracked;
  const line = last && FORTUNES[last.line] ? (last.line + STEP * Math.max(1, Math.abs(day - last.day))) % FORTUNES.length : Math.floor(Math.random() * FORTUNES.length);
  cracked = { day, line };
  remember("fortune", cracked);
  listeners.forEach((l) => l());
}
function subscribe(listener: () => void) {
  // A page that stays open gets a new cookie on the next day.
  const timer = setInterval(listener, 60_000);
  listeners.add(listener);
  document.addEventListener("visibilitychange", listener);
  return () => {
    clearInterval(timer);
    listeners.delete(listener);
    document.removeEventListener("visibilitychange", listener);
  };
}

const RIM = "M17 65C18 49 38 39 60 37.5C70 36.5 77 40 85 39C96 36 108 36 119 40C134 45 143 54 143 65";
const FRONT = `${RIM}C143 82 129 93 115 101C106 106 99 104 95 96C91 87 88 79 82 74C76 79 74 86 70 95C66 104 59 107 50 102C35 94 17 83 17 65Z`;
const BACK = "M17 65C15 43 44 25 82 25.5C119 25 145 43 143 65";
const BREAK = "L77 36 86 45 78 53 86 61 79 68 82 74";

/** A round wafer folded once and bent over its fold: a back, a front, and the dark gap between them. */
function Cookie({ open }: { open: boolean }) {
  const id = useId();
  const fill = (name: string) => `url(#${id}${name})`;
  const back = (
    <>
      <path d="M68 94C72 80 77 72 82 68C88 72 93 82 97 94C92 89 87 87 82 87C77 87 72 89 68 94Z" fill="#4a1d08" />
      <path d={`${BACK}C130 48 32 48 17 65Z`} fill={fill("gap")} />
      <path d={BACK} fill="none" stroke="#c87b30" strokeWidth="2.6" strokeLinecap="round" />
    </>
  );
  const front = (
    <>
      <path d={FRONT} fill={fill("wafer")} />
      <g clipPath={fill("front")}>
        <ellipse cx="82" cy="73" rx="17" ry="28" fill={fill("toast")} />
        <ellipse cx="56" cy="106" rx="24" ry="15" fill={fill("toast")} opacity=".7" />
        <ellipse cx="110" cy="105" rx="26" ry="16" fill={fill("toast")} opacity=".8" />
        <path d="M82 76C78 64 79 54 85 44C84 55 86 65 82 76Z" fill="#7a350d" opacity=".55" />
        <ellipse cx="46" cy="60" rx="21" ry="12" transform="rotate(-24 46 60)" fill={fill("light")} />
        <ellipse cx="117" cy="60" rx="17" ry="10" transform="rotate(22 117 60)" fill={fill("light")} opacity=".75" />
        <path d="M35 78h.01M42 84h.01M104 80h.01M111 74h.01M61 49h.01M126 77h.01" stroke="#a5551a" strokeWidth="1.5" strokeLinecap="round" opacity=".5" />
      </g>
      <path d="M50 102C59 107 66 104 70 95C74 86 76 79 82 74C88 79 91 87 95 96C99 104 106 106 115 101" fill="none" stroke="#95491a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d={RIM} fill="none" stroke="#a5551a" strokeWidth="3" strokeLinecap="round" />
      <path d="M19 64C21 51 39 42 60 40.5C70 39.5 77 43 85 42C96 39 108 39 118 43C132 48 140 55 141 64" fill="none" stroke="#ffeab8" strokeWidth="1.3" strokeLinecap="round" opacity=".9" />
    </>
  );
  return (
    <svg viewBox="0 0 160 120" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}wafer`} gradientUnits="userSpaceOnUse" cx="50" cy="50" r="104">
          <stop offset="0" stopColor="#ffdf9a" />
          <stop offset=".35" stopColor="#f6b95c" />
          <stop offset=".72" stopColor="#dc8c33" />
          <stop offset="1" stopColor="#a9581a" />
        </radialGradient>
        <linearGradient id={`${id}gap`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b96f2a" />
          <stop offset=".45" stopColor="#6d310e" />
          <stop offset="1" stopColor="#3d1706" />
        </linearGradient>
        <radialGradient id={`${id}toast`}>
          <stop offset="0" stopColor="#7a350d" stopOpacity=".9" />
          <stop offset=".5" stopColor="#8a4414" stopOpacity=".4" />
          <stop offset="1" stopColor="#a55a1c" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}light`}>
          <stop offset="0" stopColor="#fff6d2" stopOpacity=".95" />
          <stop offset=".5" stopColor="#ffe6a6" stopOpacity=".45" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}front`}>
          <path d={FRONT} />
        </clipPath>
        <clipPath id={`${id}left`}>
          <path d={`M0 0H78L84 28${BREAK}V130H0Z`} />
        </clipPath>
        <clipPath id={`${id}right`}>
          <path d={`M170 0H78L84 28${BREAK}V130H170Z`} />
        </clipPath>
      </defs>
      <ellipse cx="80" cy="107" rx="52" ry="6" fill="#2a0c04" opacity=".4" />
      {open ? (
        <>
          {["left", "right"].map((side) => (
            <g key={side} className={`cookie-${side}`}>
              <g clipPath={fill(side)}>
                {back}
                {front}
                <path d={`M83 27${BREAK}`} fill="none" stroke="#8a4414" strokeWidth="7" opacity=".5" />
                <path d={`M83 27${BREAK}`} fill="none" stroke="#ffecc4" strokeWidth="4.5" />
              </g>
            </g>
          ))}
          <g className="crumbs" fill="#f6b95c">
            <path d="m79 100 4-2 2 4-4 1z" />
            <path d="m70 106 3-1 1 2-3 1z" fill="#ffdf9a" />
            <path d="m91 105 3-2 2 2-3 2z" fill="#dc8c33" />
          </g>
        </>
      ) : (
        <g className="cookie">
          <g transform="rotate(-7 80 70)">
            {back}
            {/* The end of the paper slip looks out. */}
            <g transform="rotate(14 106 40)">
              <path d="M93 50V12q9 3 20 0V50Z" fill="#fff6e3" />
              <path d="M93 50V37h20V50Z" fill="#c08a52" opacity=".45" />
              <path d="M98 20h10M98 25h7" stroke="#c4552f" strokeWidth="1.6" strokeLinecap="round" />
            </g>
            {front}
          </g>
        </g>
      )}
    </svg>
  );
}

/** One fortune cookie a day. */
export function Fortune() {
  const line = useSyncExternalStore(subscribe, readLine, () => -1);
  const [fresh, setFresh] = useState(false);
  const open = line >= 0;
  return (
    <div className="flex flex-col items-center text-center">
      {/* It stays a button when it is open, so that the keyboard does not lose its place. */}
      <button
        type="button"
        className="fortune"
        data-open={open}
        data-fresh={fresh}
        aria-disabled={open}
        aria-label={open ? "Today's fortune cookie, open" : "Crack today's fortune cookie"}
        onClick={() => {
          if (open) return;
          setFresh(true);
          crack();
          music.chime();
        }}
      >
        <Cookie open={open} />
      </button>
      <div className="w-full max-w-sm" aria-live="polite">
        {open ? (
          <p className="fortune-slip font-hand" data-fresh={fresh}>
            {FORTUNES[line]}
          </p>
        ) : (
          <p className="mt-2 text-mist">Tap the cookie for today&apos;s fortune.</p>
        )}
      </div>
    </div>
  );
}
