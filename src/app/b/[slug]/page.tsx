import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { cache, Suspense } from "react";
import { currentBox } from "@/lib/auth";
import { boxBySlug, countGifts } from "@/lib/store";
import { localYear } from "@/lib/unlock";
import { FriendBox } from "./FriendBox";

type Props = { params: Promise<{ slug: string }> };
// The page and its metadata ask for the same box.
const findBox = cache(boxBySlug);

/**
 * Runs long before React has arrived: it keeps a tap on a gift for useEarlyTap and shows that it was felt.
 * The tap goes no further, so that it cannot count twice.
 */
const EARLY_TAPS = `addEventListener("click", (window.earlyTaps = function (e) {
  var gift = e.target.closest && e.target.closest("[data-gift]");
  if (!gift) return;
  e.stopPropagation();
  document.querySelectorAll("[data-tapped]").forEach(function (g) { g.removeAttribute("data-tapped"); });
  gift.setAttribute("data-tapped", "");
  window.earlyTaps.gift = gift.getAttribute("data-gift");
}), true)`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const box = await findBox(slug);
  const robots = { index: false, follow: false };
  if (!box) return { title: "Box not found", robots };
  const title = `${box.ownerName}'s wish box`;
  const description = box.unlocked
    ? "Happy New Year! Leave a wish, it can be read right away."
    : `Leave a secret wish. It stays sealed until ${localYear(box.unlockAt, box.timezone)} begins.`;
  const url = box.preview ? `/api/box/${slug}/preview?v=${box.preview.slice(0, 8)}` : `/preview/${box.look.theme}.jpg`;
  return {
    title,
    description,
    robots,
    openGraph: { type: "website", siteName: "Wish Box", title, description, url: `/b/${slug}`, images: [{ url, width: 1000, height: 525, alt: title }] },
    twitter: { card: "summary_large_image" },
  };
}

export default function Page({ params }: Props) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: EARLY_TAPS }} />
      <Suspense fallback={<p className="py-20 text-center text-mist">Finding the box…</p>}>
        <Box params={params} />
      </Suspense>
    </>
  );
}

async function Box({ params }: Props) {
  await connection();
  const { slug } = await params;
  const box = await findBox(slug);
  if (!box) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="text-4xl">We could not find this box</h1>
        <p className="mb-6 mt-3 text-mist">The link may be incomplete, or the owner has deleted the box.</p>
        <Link href="/create" className="btn w-full">
          Make my own box
        </Link>
      </div>
    );
  }
  const [total, mine] = await Promise.all([countGifts(box.id), currentBox()]);
  return (
    <FriendBox
      key={slug}
      slug={slug}
      owner={box.ownerName}
      greeting={box.greeting}
      look={box.look}
      total={total}
      unlockAt={box.unlockAt.getTime()}
      unlocked={box.unlocked}
      year={localYear(box.unlockAt, box.timezone)}
      owns={mine === box.id}
    />
  );
}
