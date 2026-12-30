import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CardCover, FONT_CLASS } from "@/components/WishCard";
import { currentBox } from "@/lib/auth";
import { boxById, openedGifts } from "@/lib/store";
import { localYear } from "@/lib/unlock";
import { PrintButton } from "./PrintButton";
import { ShareWishButton } from "./ShareWishButton";

export const metadata: Metadata = { title: "My wishes", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <Suspense fallback={<p className="py-20 text-center text-mist">Collecting your wishes…</p>}>
      <Book />
    </Suspense>
  );
}

/** Every opened wish on one page, to print or to keep as a file. The site will not be here for ever. */
async function Book() {
  const id = await currentBox();
  const box = id && (await boxById(id));
  const gifts = box ? await openedGifts(box.id) : [];
  if (!box || !gifts.length) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="text-4xl">Nothing to keep yet</h1>
        <p className="mb-6 mt-3 text-mist">Wishes appear here after you have opened them.</p>
        <Link href="/my-box" className="btn w-full">
          Go to my box
        </Link>
      </div>
    );
  }
  const year = localYear(box.unlockAt, box.timezone);
  return (
    <div className="book">
      <h1 className="text-center text-4xl [overflow-wrap:anywhere] sm:text-5xl">
        {box.ownerName}&rsquo;s wishes for {year}
      </h1>
      <PrintButton />
      <ul className="mt-6 grid gap-5 sm:grid-cols-2">
        {gifts.map((g) => (
          <li key={g.id} className="book-wish flex gap-4 rounded-2xl bg-[#fff6e3] p-4 text-[#4a1019]">
            <div className="wish-card w-24 shrink-0 self-start">
              <CardCover card={g.card} className="h-full" />
            </div>
            <div className="min-w-0 flex-1">
              <p className={`${FONT_CLASS[g.card.font]} whitespace-pre-wrap text-lg leading-snug [overflow-wrap:anywhere]`}>{g.message || "A wish in their own voice."}</p>
              {g.promise && <p className="mt-2 font-semibold">Promise: {g.promise}</p>}
              <p className="mt-2 [overflow-wrap:anywhere]">{g.senderName ? `From ${g.senderName}` : "Anonymous"}</p>
              {/* eslint-disable-next-line @next/next/no-img-element -- private, already small, and only for this owner */}
              {g.photo && <img src={`/api/gift/${g.id}/photo`} alt={`Photo from ${g.senderName ?? "someone"}`} className="mt-3 w-full rounded-lg" />}
              <ShareWishButton
                source={{
                  kind: "card",
                  card: g.card,
                  to: box.ownerName,
                  message: g.message,
                  from: g.senderName ?? "Anonymous",
                  promise: g.promise,
                  photo: g.photo ? `/api/gift/${g.id}/photo` : null,
                  year,
                }}
                caption={g.senderName ? `A New Year wish from ${g.senderName}. Thank you!` : "A New Year wish from my box."}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
