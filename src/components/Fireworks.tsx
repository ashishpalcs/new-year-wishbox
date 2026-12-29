"use client";

import confetti from "canvas-confetti";
import { useEffect } from "react";

export function Fireworks() {
  useEffect(() => {
    const timers = Array.from({ length: 7 }, (_, i) =>
      setTimeout(() => {
        confetti({
          particleCount: 55,
          spread: 360,
          startVelocity: 24,
          gravity: 0.6,
          ticks: 90,
          scalar: 0.8,
          colors: ["#ffc857", "#ff8a70", "#fff6e3", "#c9a6ff"],
          origin: { x: 0.15 + Math.random() * 0.7, y: 0.1 + Math.random() * 0.3 },
          disableForReducedMotion: true,
        });
      }, i * 550),
    );
    return () => timers.forEach(clearTimeout);
  }, []);
  return null;
}
