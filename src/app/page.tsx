import type { Metadata } from "next";
import Link from "next/link";
import { Greeting } from "@/components/Greeting";
import { HomeActions } from "@/components/HomeActions";
import { Scene } from "@/components/Scene";
import { CardCover } from "@/components/WishCard";
import { PLAIN_LOOK, type Card } from "@/lib/options";
import { siteOrigin } from "@/lib/site";

const title = "Wish Box: Free New Year Wishes, Wish Boxes & Cards";
const description = "Collect secret New Year wishes from friends sealed till midnight, or create custom Happy New Year cards with photos, voice messages, and music for WhatsApp Status and Instagram Story. Free, no account.";
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "Wish Box", title, description, url: "/", images: [{ url: "/preview/home.jpg", width: 1000, height: 525, alt: "Wish Box: New Year wishes sealed till midnight" }] },
  twitter: { card: "summary_large_image", title, description, images: ["/preview/home.jpg"] },
};

const site = siteOrigin();
const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Wish Box",
  ...(site && { url: site }),
  description,
  applicationCategory: "LifestyleApplication",
  operatingSystem: "Any",
  isAccessibleForFree: true,
  inLanguage: ["en", "hi"],
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  featureList: [
    "Secret New Year wish box that unlocks at midnight on 1 January",
    "Custom and ready-made Happy New Year cards with colors, stickers, drawings, and music",
    "Photo, voice message, and golden-ticket promise attachments",
    "Anonymous wish sending with no account required",
    "Share as WhatsApp Status, Instagram Story, or chat picture and video",
  ],
};

const EXAMPLES: Pick<Card, "design" | "sticker" | "font" | "title">[] = [
  { design: "kites", sticker: "kite", font: "round", title: "Fly high" },
  { design: "marigold", sticker: "diya", font: "classic", title: "नया साल मुबारक" },
  { design: "gold", sticker: "cheers", font: "hand", title: "Cheers to us" },
];

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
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
