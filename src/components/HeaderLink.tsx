"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMine } from "@/lib/phone";

/** The way back to one's own box. Friends who only came to leave a wish do not need it. */
export function HeaderLink() {
  const visiting = /^\/[bc]\//.test(usePathname());
  const mine = useMine();
  if (visiting && !mine.length) return null;
  return (
    <Link href={mine.length ? "/my-box" : "/open"} className="link flex min-h-11 items-center px-2">
      My box
    </Link>
  );
}
