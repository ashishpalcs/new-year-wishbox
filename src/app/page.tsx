import Link from "next/link";
import { Fortune, Greeting } from "@/components/Greeting";
import { Scene } from "@/components/Scene";
import { CardCover } from "@/components/WishCard";
import type { Card } from "@/lib/options";

const EXAMPLES: Pick<Card, "design" | "sticker" | "font" | "title">[] = [
  { design: "garden", sticker: "flower", font: "fancy", title: "Fresh starts" },
  { design: "marigold", sticker: "diya", font: "classic", title: "नया साल मुबारक" },
  { design: "gold", sticker: "cheers", font: "hand", title: "Cheers to us" },
];

export default function Home() {
  return (
    <>
      <div className="pt-4 text-center">
        <Greeting />
        <h1 className="mx-auto max-w-lg text-5xl sm:text-6xl">Wishes, sealed till midnight</h1>
      </div>
      <Scene theme="coral" open />
      <div className="mx-auto max-w-md text-center">
        <Link href="/create" className="btn w-full sm:w-auto">
          Make my wish box
        </Link>
        <p className="mt-5 text-lg text-mist">Share the link, collect gifts from friends, and open them when the New Year begins. Free, no account.</p>
      </div>
      <section className="mt-24 text-center">
        <h2 className="text-4xl">A card inside every gift</h2>
        <p className="mx-auto mt-3 max-w-md text-lg text-mist">
          Friends design it. You see who it is from only when you open it.
        </p>
        <div className="mt-9 flex justify-center">
          {EXAMPLES.map((card, i) => (
            <div key={card.design} className="wish-card -mx-1 w-30 sm:w-48" style={{ transform: `rotate(${(i - 1) * 8}deg) translateY(${i === 1 ? -10 : 6}px)`, zIndex: i === 1 ? 1 : 0 }}>
              <CardCover card={card} className="h-full" />
            </div>
          ))}
        </div>
      </section>
      <section className="mt-24 text-center">
        <h2 className="mb-5 text-4xl">What does your year hold?</h2>
        <Fortune />
      </section>
    </>
  );
}
