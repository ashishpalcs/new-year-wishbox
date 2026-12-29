import type { Metadata } from "next";
import { CardMaker } from "./CardMaker";

const title = "Make a New Year card";
const description = "Choose a card or draw your own, add a wish, a photo or your voice, and send it on WhatsApp.";
export const metadata: Metadata = {
  title,
  description,
  openGraph: { type: "website", siteName: "Wish Box", title, description, url: "/card", images: [{ url: "/preview/card.jpg", width: 1000, height: 525 }] },
};
export default function Page() {
  return <CardMaker />;
}
