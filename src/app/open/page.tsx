import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CodeForm } from "@/components/CodeForm";
import { currentBox } from "@/lib/auth";

export const metadata: Metadata = { title: "Open my box", robots: { index: false, follow: false } };
export default function Page() {
  return (
    <div className="mx-auto max-w-md pt-4">
      <h1 className="text-center text-4xl sm:text-5xl">Open your wish box</h1>
      <Suspense>
        <SignedIn />
      </Suspense>
      <p className="mb-5 mt-3 text-center text-mist">Use the private code you saved when you made it.</p>
      <CodeForm />
      <p className="mt-6 text-center">
        <Link href="/create" className="link inline-flex min-h-11 items-center px-3">
          I do not have a box yet
        </Link>
      </p>
    </div>
  );
}

async function SignedIn() {
  if (!(await currentBox())) return null;
  return (
    <div className="mt-5">
      <Link href="/my-box" className="btn w-full">
        Go to my box
      </Link>
      <p className="mt-6 text-center text-mist">Or open another box:</p>
    </div>
  );
}
