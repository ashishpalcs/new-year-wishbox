import type { Metadata, Viewport } from "next";
import { Baloo_2, Hind, Kalam, Rozha_One, Tillana, Yatra_One } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { ArtDefs } from "@/components/ArtDefs";
import { HeaderLink } from "@/components/HeaderLink";
import { MusicPlayer } from "@/components/MusicPlayer";
import { siteOrigin } from "@/lib/site";
import "./globals.css";
import "./scene.css";
import "./card.css";
import "./music.css";
import "./fortune.css";
import "./stage.css";

// Every face includes Devanagari, so Hindi names and messages match the design.
const rozha = Rozha_One({ variable: "--font-rozha", subsets: ["latin", "devanagari"], weight: "400" });
const hind = Hind({ variable: "--font-hind", subsets: ["latin", "devanagari"], weight: ["400", "600"] });
// Card lettering, fetched only when a card uses it.
const kalam = Kalam({ variable: "--font-kalam", subsets: ["latin", "devanagari"], weight: "400", preload: false });
const tillana = Tillana({ variable: "--font-tillana", subsets: ["latin", "devanagari"], weight: "500", preload: false });
const baloo = Baloo_2({ variable: "--font-baloo", subsets: ["latin", "devanagari"], weight: "600", preload: false });
const yatra = Yatra_One({ variable: "--font-yatra", subsets: ["latin", "devanagari"], weight: "400", preload: false });

const site = siteOrigin();
export const metadata: Metadata = {
  ...(site && { metadataBase: new URL(site) }),
  applicationName: "Wish Box",
  title: { default: "Wish Box: New Year wishes, sealed till midnight", template: "%s | Wish Box" },
  description:
    "Create a free New Year wish box or make custom New Year cards with wishes, photos, voice messages, and music. Share on WhatsApp Status or Instagram Story—no account needed.",
  keywords: [
    "New Year wishes",
    "Happy New Year wishes",
    "New Year wish box",
    "secret New Year wishes",
    "New Year greeting card",
    "custom New Year card",
    "New Year wishes for WhatsApp Status",
    "New Year Instagram Story card",
    "Hindi New Year wishes",
    "voice New Year wish",
    "free New Year card maker",
  ],
  verification: {
    google: "4reuEOlQL2IQUt8HVjhU2uscNtv2HjwVI32EGJRQOpc",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    siteName: "Wish Box",
    title: "Wish Box: New Year wishes, sealed till midnight",
    description: "Create a free New Year wish box or make custom New Year cards with wishes, photos, voice messages, and music.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Wish Box: New Year wishes, sealed till midnight",
    description: "Friends fill your box with cards and secret wishes sealed until midnight. Free, no account.",
  },
};
export const viewport: Viewport = { themeColor: "#1d0709" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${[rozha, hind, kalam, tillana, baloo, yatra].map((f) => f.variable).join(" ")} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <ArtDefs />
        <header className="sticky top-0 z-30 bg-night">
          <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-2 pl-5 pr-3">
            <Link href="/" className="flex min-h-11 items-center font-display text-2xl text-gold">
              Wish Box
            </Link>
            <div className="flex items-center gap-1">
              <MusicPlayer />
              <Suspense>
                <HeaderLink />
              </Suspense>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-16 pt-5">{children}</main>
        <footer className="mx-auto w-full max-w-3xl px-5 py-4 text-mist">
          <Link href="/privacy" className="link inline-flex min-h-11 items-center">
            Privacy
          </Link>
        </footer>
      </body>
    </html>
  );
}
