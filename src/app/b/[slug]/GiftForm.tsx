"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { sendGift } from "@/app/actions";
import { ErrorText, OFFLINE } from "@/components/ErrorText";
import { Gift } from "@/components/Gift";
import { GiftPicker } from "@/components/GiftPicker";
import { LIMITS, type GiftType } from "@/lib/options";

export function GiftForm({ slug, owner }: { slug: string; owner: string }) {
  const router = useRouter();
  const [type, setType] = useState<GiftType>("present");
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();

  if (sent) {
    return (
      <div className="panel text-center" role="status">
        <Gift type={type} className="mx-auto w-24" />
        <h2 className="mt-3 break-words text-3xl font-bold">Your gift is in {owner}&rsquo;s box</h2>
        <p className="mb-6 mt-2 text-mist">Now make a box of your own and see who fills it.</p>
        <div className="flex flex-col gap-3">
          <Link href="/create" className="btn">
            Make my own box
          </Link>
          <button type="button" className="btn-quiet" onClick={() => { setSent(false); setMessage(""); }}>
            Leave another gift
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="panel space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        start(async () => {
          try {
            const r = await sendGift({ slug, type, message, name, anonymous });
            if (!r.ok) return setError(r.error);
            setSent(true);
            router.refresh();
          } catch {
            setError(OFFLINE);
          }
        });
      }}
    >
      <h2 className="text-2xl font-bold">Leave a gift</h2>
      <GiftPicker value={type} onChange={setType} />
      <label className="block">
        <span className="mb-2 block font-semibold">Message inside</span>
        <textarea className="field" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={LIMITS.message} required />
        <span className="mt-1 block text-right text-sm text-mist">
          {message.length} of {LIMITS.message}
        </span>
      </label>
      <div className="space-y-3">
        {!anonymous && (
          <label className="block">
            <span className="mb-2 block font-semibold">Your name</span>
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={LIMITS.name} required autoComplete="given-name" />
          </label>
        )}
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input type="checkbox" className="size-6 shrink-0 accent-gold" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
          Send anonymously
        </label>
        <p className="text-mist">
          {anonymous ? "Your name will not be saved. The owner sees “Anonymous”." : "The owner sees your name. Other visitors do not."}
        </p>
      </div>
      {error && <ErrorText>{error}</ErrorText>}
      <button className="btn w-full" disabled={pending}>
        {pending ? "Sending…" : "Send gift"}
      </button>
    </form>
  );
}
