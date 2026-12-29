"use client";

import Link from "next/link";
import { useMine } from "@/lib/phone";

/** The two things to do here. Whoever already has a box is taken back to it. */
export function HomeActions() {
  const owner = useMine().length > 0;
  return (
    <div className="mx-auto flex max-w-sm flex-col gap-3">
      <Link href={owner ? "/my-box" : "/create"} className="btn">
        {owner ? "Go to my box" : "Make my wish box"}
      </Link>
      <Link href="/card" className="btn-quiet min-h-13 text-lg">
        Send a New Year card
      </Link>
    </div>
  );
}
