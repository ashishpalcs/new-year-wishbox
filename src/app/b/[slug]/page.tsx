import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Countdown } from "@/components/Countdown";
import { Gift } from "@/components/Gift";
import { Scene } from "@/components/Scene";
import { boxBySlug, publicGifts } from "@/lib/store";
import { GiftForm } from "./GiftForm";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const box = await boxBySlug((await params).slug);
  return {
    title: box ? `${box.ownerName}'s wish box` : "Box not found",
    description: "Leave a New Year gift with a message inside.",
    robots: { index: false, follow: false },
  };
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<p className="py-20 text-center text-mist">Finding the box…</p>}>
      <Box params={params} />
    </Suspense>
  );
}

async function Box({ params }: Props) {
  await connection();
  const box = await boxBySlug((await params).slug);
  if (!box) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-3xl font-bold">We could not find this box</h1>
        <p className="mb-6 mt-3 text-mist">The link may be incomplete, or the owner has deleted the box.</p>
        <Link href="/create" className="btn">
          Make my own box
        </Link>
      </div>
    );
  }
  const gifts = await publicGifts(box.id);
  return (
    <>
      <div className="mb-5 text-center">
        <h1 className="break-words text-4xl font-bold">{box.ownerName}&rsquo;s wish box</h1>
        {box.greeting && <p className="mx-auto mt-3 max-w-lg break-words text-lg">{box.greeting}</p>}
      </div>
      <Scene theme={box.theme} open={box.unlocked}>
        <div className="mx-auto flex max-w-sm flex-wrap justify-center gap-1">
          {gifts.types.map((t, i) => (
            <Gift key={i} type={t} className="w-14" />
          ))}
        </div>
        <p className="mt-3 text-center">
          {gifts.total === 0 ? "No gifts yet. Yours could be the first." : gifts.total === 1 ? "1 gift inside" : `${gifts.total} gifts inside`}
        </p>
      </Scene>
      <div className="mx-auto max-w-lg">
        <div className="my-7">
          {box.unlocked ? (
            <p className="text-center text-lg">This box is open, so your message can be read as soon as you send it.</p>
          ) : (
            <Countdown to={box.unlockAt.getTime()} />
          )}
        </div>
        <GiftForm slug={box.slug} owner={box.ownerName} />
      </div>
    </>
  );
}
