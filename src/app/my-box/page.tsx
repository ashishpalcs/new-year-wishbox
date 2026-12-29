import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { COOKIE, readSession } from "@/lib/auth";
import { boxById, ownerGifts } from "@/lib/store";
import { localYear } from "@/lib/unlock";
import { MyBox } from "./MyBox";

export const metadata: Metadata = { title: "My box", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <Suspense fallback={<p className="py-20 text-center text-mist">Fetching your box…</p>}>
      <Load />
    </Suspense>
  );
}

async function Load() {
  const id = readSession((await cookies()).get(COOKIE)?.value);
  const box = id && (await boxById(id));
  if (!box) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-3xl font-bold">Enter your code to see your box</h1>
        <p className="mb-6 mt-3 text-mist">This browser is not signed in to a wish box.</p>
        <Link href="/open" className="btn">
          Enter my code
        </Link>
      </div>
    );
  }
  return (
    <MyBox
      slug={box.slug}
      name={box.ownerName}
      theme={box.theme}
      unlockAt={box.unlockAt.getTime()}
      year={localYear(box.unlockAt, box.timezone)}
      unlocked={box.unlocked}
      gifts={await ownerGifts(box.id)}
    />
  );
}
