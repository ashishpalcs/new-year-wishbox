import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { cache, Suspense } from "react";
import { cardBySlug } from "@/lib/store";
import { CardView } from "./CardView";

type Props = { params: Promise<{ slug: string }> };
const findCard = cache(cardBySlug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const card = await findCard(slug);
  const robots = { index: false, follow: false };
  if (!card) return { title: "Card not found", robots };
  const title = card.toName ? `A New Year card for ${card.toName}` : "A New Year card for you";
  const description = `From ${card.senderName}. Tap to open it, and turn the sound on.`;
  const url = card.preview ? `/api/card/${slug}/preview?v=${card.preview.slice(0, 8)}` : "/preview/card.jpg";
  return {
    title,
    description,
    robots,
    openGraph: { type: "website", siteName: "Wish Box", title, description, url: `/c/${slug}`, images: [{ url, width: 1000, height: 525, alt: title }] },
    twitter: { card: "summary_large_image" },
  };
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<p className="py-20 text-center text-mist">Fetching your card…</p>}>
      <Card params={params} />
    </Suspense>
  );
}

async function Card({ params }: Props) {
  await connection();
  const { slug } = await params;
  const sent = await findCard(slug);
  if (!sent) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="text-4xl">This card is not here any more</h1>
        <p className="mb-6 mt-3 text-mist">The link may be incomplete, or the sender has taken the card back.</p>
        <Link href="/card" className="btn w-full">
          Make a New Year card
        </Link>
      </div>
    );
  }
  const { card, toName, message, senderName, promise, photo, voice } = sent;
  return (
    <CardView
      key={slug}
      to={toName}
      slug={slug}
      wish={{ card, message, senderName, promise, photo: photo ? `/api/card/${slug}/photo` : null, voice: voice ? `/api/card/${slug}/voice` : null }}
    />
  );
}
