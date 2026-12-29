import type { Metadata } from "next";
import Link from "next/link";
import { Greeting } from "@/components/Greeting";
import { HomeActions } from "@/components/HomeActions";
import { Scene } from "@/components/Scene";
import { CardCover } from "@/components/WishCard";
import { PLAIN_LOOK, type Card } from "@/lib/options";

const title = "Wish Box: New Year wishes, sealed till midnight";
const description = "Friends fill your box with cards. You open them when the New Year begins. Free, no account.";
export const metadata: Metadata = {
  openGraph: { type: "website", siteName: "Wish Box", title, description, url: "/", images: [{ url: "/preview/home.jpg", width: 1000, height: 525 }] },
  twitter: { card: "summary_large_image" },
};

const EXAMPLES: Pick<Card, "design" | "sticker" | "font" | "title">[] = [
  { design: "kites", sticker: "kite", font: "round", title: "Fly high" },
  { design: "marigold", sticker: "diya", font: "classic", title: "नया साल मुबारक" },
  { design: "gold", sticker: "cheers", font: "hand", title: "Cheers to us" },
];

export default function Home() {
  return (
    <>
      <div className="text-center">
        <Greeting />
        <h1 className="mx-auto max-w-lg text-4xl min-[380px]:text-5xl sm:text-6xl">Wishes, sealed till midnight</h1>
      </div>
      <Scene look={PLAIN_LOOK} open lights={9} size="big" hint />
      <HomeActions />
      <p className="mx-auto mt-5 max-w-sm text-center text-lg text-mist">Friends fill your box with cards. You open them when the New Year begins. Free, no account.</p>

      <section className="mt-20 text-center">
        <h2 className="mx-auto max-w-md text-4xl">A card, a photo, your own voice</h2>
        <Link href="/card" aria-label="Make a New Year card" className="mt-9 flex justify-center">
          {EXAMPLES.map((card, i) => (
            <span key={card.design} className="wish-card -mx-1 w-30 sm:w-48" style={{ transform: `rotate(${(i - 1) * 8}deg) translateY(${i === 1 ? -10 : 6}px)`, zIndex: i === 1 ? 1 : 0 }}>
              <CardCover card={card} className="h-full" />
            </span>
          ))}
        </Link>
        <p className="mx-auto mt-10 max-w-sm text-lg text-mist">Choose a card or draw one. Give it a song. Send it on WhatsApp, or put it on your Status.</p>
      </section>
    </>
  );
}
