import type { Metadata } from "next";
import { Suspense } from "react";
import { CodeForm } from "@/components/CodeForm";
import { currentBox } from "@/lib/auth";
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
  const id = await currentBox();
  const box = id && (await boxById(id));
  if (!box) {
    return (
      <div className="mx-auto max-w-md pt-4">
        <h1 className="text-center text-4xl sm:text-5xl">Open your wish box</h1>
        <p className="mb-5 mt-3 text-center text-mist">Use the private code you saved when you made it.</p>
        <CodeForm />
      </div>
    );
  }
  return (
    <MyBox
      key={box.slug}
      slug={box.slug}
      name={box.ownerName}
      greeting={box.greeting}
      look={box.look}
      unlockAt={box.unlockAt.getTime()}
      year={localYear(box.unlockAt, box.timezone)}
      unlocked={box.unlocked}
      drawn={!!box.preview}
      gifts={await ownerGifts(box.id)}
    />
  );
}
