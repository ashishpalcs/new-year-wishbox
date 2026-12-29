import Link from "next/link";
import { Fortune, Greeting } from "@/components/Greeting";
import { Gift } from "@/components/Gift";
import { Scene } from "@/components/Scene";
import { CardCover } from "@/components/WishCard";
import type { Card } from "@/lib/options";

const EXAMPLES: Card[] = [
  { design: "garden", sticker: "flower", font: "fancy", title: "Fresh starts" },
  { design: "marigold", sticker: "diya", font: "classic", title: "नया साल मुबारक" },
  { design: "gold", sticker: "cheers", font: "hand", title: "Cheers to us" },
];

export default function Home() {
  return (
    <>
      <Scene theme="coral" open>
        <div className="flex justify-center gap-1">
          {(["lantern", "present", "star", "bouquet", "sweets"] as const).map((g, i) => (
            <span key={g} className="gift-drop" style={{ animationDelay: `${0.3 + i * 0.12}s` }}>
              <Gift type={g} className="w-14 sm:w-20" />
            </span>
          ))}
        </div>
      </Scene>
      <div className="mx-auto mt-9 max-w-xl text-center">
        <Greeting />
        <h1 className="text-5xl sm:text-6xl">New Year wishes, sealed till midnight</h1>
        <p className="mt-4 text-lg text-mist">
          Make a wish box and share its link. Friends leave gifts with a card inside, signed or anonymous. You open them
          when the New Year begins.
        </p>
        <Link href="/create" className="btn mt-7 w-full sm:w-auto">
          Make my wish box
        </Link>
        <p className="mt-4 text-mist">Free, with no account needed.</p>
      </div>
      <section className="mt-16 text-center">
        <h2 className="text-4xl">Every gift holds a card they designed</h2>
        <p className="mx-auto mt-3 max-w-md text-lg text-mist">
          Friends choose the design, sticker, lettering and words. Until it opens, your box only shows how many gifts are
          inside.
        </p>
        <div className="mt-9 flex justify-center">
          {EXAMPLES.map((card, i) => (
            <div key={card.design} className="wish-card -mx-1 w-30 sm:w-48" style={{ transform: `rotate(${(i - 1) * 8}deg) translateY(${i === 1 ? -10 : 6}px)`, zIndex: i === 1 ? 1 : 0 }}>
              <CardCover card={card} className="h-full" />
            </div>
          ))}
        </div>
      </section>
      <section className="mt-20 text-center">
        <h2 className="mb-5 text-4xl">What does your year hold?</h2>
        <Fortune />
      </section>
    </>
  );
}
