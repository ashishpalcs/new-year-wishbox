import type { GiftType } from "@/lib/options";
import { GIFT_ART } from "./art/gifts";

export function Gift({ type, className = "" }: { type: GiftType; className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={`gift ${className}`} aria-hidden="true">
      {GIFT_ART[type]}
    </svg>
  );
}
