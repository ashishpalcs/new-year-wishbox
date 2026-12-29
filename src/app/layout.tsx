import type { Metadata, Viewport } from "next";
import { Baloo_2, Hind } from "next/font/google";
import Link from "next/link";
import "./globals.css";

// Both faces include Devanagari, so Hindi names and messages match the design.
const baloo = Baloo_2({ variable: "--font-baloo", subsets: ["latin", "devanagari"], weight: ["600", "700"] });
const hind = Hind({ variable: "--font-hind", subsets: ["latin", "devanagari"], weight: ["400", "600"] });

const site = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const metadata: Metadata = {
  ...(site && { metadataBase: new URL(site.startsWith("http") ? site : `https://${site}`) }),
  title: { default: "Wish Box: New Year wishes, sealed till midnight", template: "%s | Wish Box" },
  description: "Make a New Year wish box. Friends leave gifts with messages inside, and you open them at midnight.",
};
export const viewport: Viewport = { themeColor: "#0c1338" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${baloo.variable} ${hind.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-5 py-4">
          <Link href="/" className="font-display text-xl font-bold">
            Wish Box
          </Link>
          <Link href="/open" className="link py-2">
            I have a code
          </Link>
        </header>
        <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-16">{children}</main>
        <footer className="mx-auto w-full max-w-3xl px-5 py-6 text-mist">
          <Link href="/privacy" className="link">
            Privacy
          </Link>
        </footer>
      </body>
    </html>
  );
}
