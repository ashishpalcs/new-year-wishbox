"use client";

import type { Card } from "@/lib/options";
import { CardCover } from "./WishCard";

/** Placeholder: the card builder writes this. Choosing or making a card, with its song. */
export function CardStudio({ card, onChange, onReady }: { card: Card; onChange: (card: Card) => void; /** A ready-made card was picked; it brings a wish. */ onReady?: (message: string) => void }) {
  void onChange; void onReady;
  return (
    <div className="wish-card mx-auto w-60">
      <CardCover card={card} className="h-full" />
    </div>
  );
}
