import Link from "next/link";
import { Gift } from "@/components/Gift";
import { Scene } from "@/components/Scene";

export default function Home() {
  return (
    <>
      <Scene theme="coral">
        <div className="flex justify-center gap-1">
          {(["lantern", "present", "star", "bouquet", "sweets"] as const).map((g) => (
            <Gift key={g} type={g} className="w-14 sm:w-20" />
          ))}
        </div>
      </Scene>
      <div className="mx-auto mt-8 max-w-xl text-center">
        <h1 className="text-4xl font-bold sm:text-5xl">New Year wishes, sealed till midnight</h1>
        <p className="mt-4 text-lg text-mist">
          Make a wish box and share its link. Friends leave gifts with a message inside, signed or anonymous. You open
          them when the New Year begins.
        </p>
        <Link href="/create" className="btn mt-7 w-full sm:w-auto">
          Make my wish box
        </Link>
        <p className="mt-4 text-mist">Free, with no account needed.</p>
      </div>
    </>
  );
}
