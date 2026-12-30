import type { Metadata } from "next";
import { CardMaker } from "./CardMaker";

const title = "Make a New Year card";
const description = "Choose a card or draw your own, add a wish, a photo, voice message, or song, and share it on WhatsApp Status or Instagram Story.";
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/card" },
  openGraph: { type: "website", siteName: "Wish Box", title: `${title} | Wish Box`, description, url: "/card", images: [{ url: "/preview/card.jpg", width: 1000, height: 525, alt: "Make a New Year card" }] },
  twitter: { card: "summary_large_image", title: `${title} | Wish Box`, description, images: ["/preview/card.jpg"] },
};
export default function Page() {
  return <CardMaker />;
}
