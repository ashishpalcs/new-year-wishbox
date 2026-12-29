"use client";

import { motion, useReducedMotion } from "motion/react";
import { THEMES, type Theme } from "@/lib/options";

export function WishBox({ theme, open = false, className }: { theme: Theme; open?: boolean; className?: string }) {
  const c = THEMES[theme];
  const still = useReducedMotion();
  return (
    <svg viewBox="0 0 280 230" className={className} aria-hidden="true" style={{ overflow: "visible" }}>
      <defs>
        <radialGradient id="wishbox-glow">
          <stop offset="0" stopColor="#ffdf94" stopOpacity=".85" />
          <stop offset="1" stopColor="#ffc857" stopOpacity="0" />
        </radialGradient>
      </defs>
      <motion.ellipse
        cx="140" cy="100" rx="138" ry="95" fill="url(#wishbox-glow)"
        initial={false}
        animate={{ opacity: open ? 1 : 0.6 }}
      />
      <path d="M58 92h164v24H58z" fill="#ffe7ac" />
      <motion.g
        initial={false}
        animate={open ? { rotate: -24, x: -26, y: -40 } : { rotate: -6, x: 0, y: 0 }}
        transition={still ? { duration: 0 } : { type: "spring", stiffness: 90, damping: 11 }}
      >
        <path d="M140 58C100 60 92 22 114 20c18-1 26 20 26 38Zm0 0c40 2 48-36 26-38-18-1-26 20-26 38Z" fill={c.ribbon} stroke={c.dark} strokeWidth="3" />
        <rect x="42" y="58" width="196" height="36" rx="9" fill={c.box} />
        <path d="M42 84h196v1q0 9-9 9H51q-9 0-9-9Z" fill={c.dark} />
        <path d="M126 58h28v36h-28z" fill={c.ribbon} />
      </motion.g>
      <path d="M54 108h172l-6 96q-1 12-13 12H73q-12 0-13-12Z" fill={c.box} />
      <path d="M186 108h40l-6 96q-1 12-13 12h-27Z" fill={c.dark} opacity=".55" />
      <path d="M126 108h28v108h-28z" fill={c.ribbon} />
    </svg>
  );
}
