"use client";

import { useEffect, useEffectEvent, useId } from "react";
import { music } from "@/lib/music";
import { coverColors, type Cover } from "./art/CoverArt";
import { STICKER_ART } from "./art/stickers";
import { CardCover } from "./WishCard";

const WAX = "M59.2 23.6C60.2 26.9 58.9 30.8 58.7 34.5 58.5 38.2 59.6 42.6 58 45.7 56.5 48.8 52.3 50.6 49.4 52.9 46.5 55.2 43.9 58 40.5 59.5 37.2 61 32.8 62.6 29.2 62.1 25.7 61.5 22.5 58.2 19.2 56.2 16 54.3 11.9 53.2 9.8 50.5 7.6 47.7 7.5 43.5 6.3 39.9 5.1 36.4 2.2 32.8 2.3 29.2 2.5 25.7 5 21.8 7.1 18.9 9.3 15.9 12.3 14 15 11.5 17.7 9.1 20.1 5.4 23.4 4.2 26.7 3 30.8 4.3 34.6 4.5 38.3 4.7 42.9 3.8 46 5.5 49 7.2 50.6 11.7 52.9 14.7 55.1 17.7 58.3 20.3 59.2 23.6Z";
/** A star in a ring of dots, pressed into the wax. */
const STAR = "M31 21 34.4 29 43 29.7 36.5 35.3 38.5 43.7 31 39.2 23.5 43.7 25.5 35.3 19 29.7 27.6 29Z";
const RING = "M48 33h.1M47.2 38.3h.1M44.8 43h.1M41 46.8h.1M36.3 49.2h.1M31 50h.1M25.7 49.2h.1M21 46.8h.1M17.2 43h.1M14.8 38.3h.1M14 33h.1M14.8 27.7h.1M17.2 23h.1M21 19.2h.1M25.7 16.8h.1M31 16h.1M36.3 16.8h.1M41 19.2h.1M44.8 23h.1M47.2 27.7h.1";

function Seal({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 62 66" className={className}>
      <path d={WAX} transform="translate(.6 2.4)" fill="#3a0a06" opacity=".35" />
      <path d={WAX} fill="url(#a-red)" />
      <circle cx="31" cy="33" r="21.5" fill="#7c120f" opacity=".6" />
      <circle cx="31.4" cy="33.9" r="20.8" fill="#c22d20" />
      {/* Light from above falls on the lower edge of whatever is pressed in. */}
      {[["#ff9b7c", 0.9], ["#8a1611", 0]].map(([color, y]) => (
        <g key={color} transform={`translate(0 ${y})`}>
          <path d={STAR} fill={`${color}`} stroke={`${color}`} strokeWidth="1.5" strokeLinejoin="round" />
          <path d={RING} stroke={`${color}`} strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
      <path d="M8 27C9 17 17 9 28 8M52 47c-3 4-8 8-14 9" stroke="#ffd0b8" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".65" />
    </svg>
  );
}

function Stamp({ card }: { card: Cover }) {
  const { from, to } = coverColors(card);
  const id = useId();
  return (
    <svg viewBox="0 0 44 54" className="env-stamp">
      <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor={from} />
        <stop offset="1" stopColor={to} />
      </linearGradient>
      <rect x=".5" y="1" width="43" height="53" fill="#7a4a1c" opacity=".3" />
      <rect width="43" height="52.5" fill="#fffaf0" />
      {/* Bites in the colour of the envelope make the torn edge. */}
      <rect width="43" height="52.5" fill="none" stroke="#f5dfb3" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="0 4.775" />
      <rect x="4.5" y="4.5" width="34" height="43.5" fill={`url(#${id})`} />
      <g transform="translate(7.5 12.5) scale(.58)">{STICKER_ART[card.custom?.stickers[0]?.type ?? card.sticker]}</g>
      <g fill="none" stroke="#5a2a12" strokeWidth="1" opacity=".5">
        <circle cx="5" cy="14" r="11" />
        <circle cx="5" cy="14" r="7.5" />
        <path d="M15 7q5-3 10 0t10 0M16.5 12q5-3 10 0t10 0M16 17q5-3 10 0t10 0" />
      </g>
    </svg>
  );
}

/**
 * An envelope that takes up exactly the box of a closed WishCard of the same width.
 * "sealing": the card slides in and the wax seal lands. "sealed": it waits. "opening": the
 * seal breaks and the card rises out until it fills the box. Then `onDone` is called.
 */
export function Envelope({ card, to = "", state, onDone, className = "" }: { card: Cover; to?: string; state: "sealing" | "sealed" | "opening"; onDone?: () => void; className?: string }) {
  const id = useId();
  const { from, to: dark, ink } = coverColors(card);
  const done = useEffectEvent(() => onDone?.());

  useEffect(() => {
    if (state === "sealed") return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return done();
    const timers = state === "sealing" ? [setTimeout(() => music.seal(), 1880), setTimeout(done, 2500)] : [setTimeout(done, 2100)];
    return () => timers.forEach(clearTimeout);
  }, [state]);

  const name = to.trim() && `For ${to.trim()}`;
  return (
    <div className={`envelope ${className}`} data-state={state} aria-hidden="true">
      <div className="env-part">
        <div className="env-glow" />
        <div className="env-shadow" />
        <svg viewBox="0 0 300 123" className="env-lining">
          <defs>
            <linearGradient id={`${id}l`} x1="0" y1="0" x2="1" y2="1">
              <stop stopColor={from} />
              <stop offset="1" stopColor={dark} />
            </linearGradient>
            <pattern id={`${id}p`} width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <path d="M0 0h22M0 0v22" stroke={ink} strokeWidth="1" opacity=".35" />
              <circle cx="11" cy="11" r="2.2" fill={ink} opacity=".6" />
            </pattern>
          </defs>
          <path d="M0 123 140 5q10-9 20 0l140 118Z" fill="#f3dfb6" />
          {["l", "p"].map((k) => (
            <path key={k} d="M22 123 143 19q7-6 14 0l121 104Z" fill={`url(#${id}${k})`} />
          ))}
        </svg>
        <svg viewBox="0 0 300 216" className="env-paper">
          <rect width="300" height="216" rx="9" fill="#ecd09a" />
          {["l", "p"].map((k) => (
            <path key={k} d="M8 0h284v150H8Z" fill={`url(#${id}${k})`} />
          ))}
          <path d="M8 0h284v14H8Z" fill="#2c0a05" opacity=".25" />
        </svg>
      </div>
      <CardCover card={card} className="env-card" />
      <div className="env-part">
        <svg viewBox="0 0 300 216" className="env-paper">
          <defs>
            <linearGradient id={`${id}f`} x1="0" y1="0" x2=".3" y2="1">
              <stop stopColor="#fff6e1" />
              <stop offset="1" stopColor="#f3daa9" />
            </linearGradient>
          </defs>
          <path d="M0 9Q0-1 9 6l131 108q10 8 20 0L291 6q9-7 9 3v198q0 9-9 9H9q-9 0-9-9Z" fill={`url(#${id}f)`} />
          <path d="M0 9Q0-1 9 6l131 108-134 100q-6-2-6-8Z" fill="#b35a1c" opacity=".07" />
          <path d="M300 9q0-10-9-3L160 114l134 100q6-2 6-8Z" fill="#b35a1c" opacity=".13" />
          <path d="M6 213.5 137 115q13 9 26 0l131 98.5" fill="none" stroke="#b06a2c" strokeWidth="1.2" opacity=".45" />
          <path d="M5 212 137 113.2M295 212 163 113.2" stroke="#fffaf0" strokeWidth="1" opacity=".8" />
        </svg>
        {name && (
          <p className="env-name font-hand" style={{ fontSize: `${Math.max(4.8, Math.min(10.5, 118 / [...name].length))}cqw` }}>
            {name}
          </p>
        )}
        <Stamp card={card} />
        <svg viewBox="0 0 300 132" className="env-flap">
          {/* Two soft edges of shadow under the flap */}
          <path d="M0 6h300L163 127q-13 9-26 0Z" fill="#8c3f10" opacity=".1" />
          <path d="M1 6h298L161.5 124.5q-11.5 8.5-23 0Z" fill="#8c3f10" opacity=".18" />
          <path d="M0 5Q1 0 8 0h284q7 0 8 5L160 120q-10 8-20 0Z" fill={`url(#${id}f)`} />
          <path d="M13 4.5 144 112q6 5 12 0L287 4.5" fill="none" stroke="#c98d2c" strokeWidth="1.5" />
        </svg>
        <div className="env-seal">
          <div className="env-ring" />
          {state === "opening" ? (
            <>
              <Seal className="env-half" />
              <Seal className="env-half" />
            </>
          ) : (
            <Seal />
          )}
        </div>
      </div>
    </div>
  );
}
