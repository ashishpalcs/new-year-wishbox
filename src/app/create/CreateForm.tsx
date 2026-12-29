"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { createBox } from "@/app/actions";
import { ErrorText, OFFLINE } from "@/components/ErrorText";
import { CopyButton, ShareButtons, useOrigin, whatsapp } from "@/components/ShareButtons";
import { WishBox } from "@/components/WishBox";
import { LIMITS, THEME_KEYS, THEMES, type Theme } from "@/lib/options";

type Created = { slug: string; code: string; year: number };

export function CreateForm() {
  const [name, setName] = useState("");
  const [greeting, setGreeting] = useState("");
  const [theme, setTheme] = useState<Theme>("coral");
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Created | null>(null);
  const [pending, start] = useTransition();

  if (created) return <Ready {...created} />;

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-4xl font-bold">Make your wish box</h1>
      <WishBox theme={theme} className="mx-auto my-5 w-48" />
      <form
        className="panel space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          setError("");
          start(async () => {
            try {
              const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
              const r = await createBox({ name, greeting, theme, timezone });
              if (r.ok) {
                setCreated(r);
                window.scrollTo(0, 0);
              } else setError(r.error);
            } catch {
              setError(OFFLINE);
            }
          });
        }}
      >
        <label className="block">
          <span className="mb-2 block font-semibold">Your name</span>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={LIMITS.name} required autoComplete="given-name" />
        </label>
        <label className="block">
          <span className="mb-2 block font-semibold">Greeting for your friends (optional)</span>
          <textarea className="field" rows={2} value={greeting} onChange={(e) => setGreeting(e.target.value)} maxLength={LIMITS.greeting} placeholder="Tell me your best memory of us this year" />
        </label>
        <fieldset>
          <legend className="mb-2 font-semibold">Box colour</legend>
          <div className="flex flex-wrap gap-2">
            {THEME_KEYS.map((t) => (
              <label key={t} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border-2 border-transparent px-3 has-checked:border-gold has-focus-visible:outline-3 has-focus-visible:outline-gold">
                <input type="radio" name="theme" className="sr-only" checked={theme === t} onChange={() => setTheme(t)} />
                <span className="size-7 rounded-lg" style={{ background: THEMES[t].box }} />
                {THEMES[t].label}
              </label>
            ))}
          </div>
        </fieldset>
        {error && <ErrorText>{error}</ErrorText>}
        <button className="btn w-full" disabled={pending}>
          {pending ? "Making your box…" : "Make my wish box"}
        </button>
      </form>
    </div>
  );
}

function Ready({ slug, code, year }: Created) {
  const origin = useOrigin();
  const [saved, setSaved] = useState(false);
  const note = `My Wish Box code: ${code}\nOpen my box at ${origin}/open`;
  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-4xl font-bold">Your wish box is ready</h1>
      <section className="panel space-y-4">
        <h2 className="text-2xl font-bold">First, save your private code</h2>
        <p data-testid="code" className="select-all rounded-xl bg-night py-4 text-center text-2xl font-semibold tracking-wider text-gold">
          {code}
        </p>
        <p className="text-mist">
          This is the only way back into your box from another phone or browser. It is shown once, and we cannot recover
          it. Anyone who has it can read your messages.
        </p>
        <div className="flex flex-wrap gap-3">
          <CopyButton text={note} label="Copy code" />
          <a className="btn-quiet" href={whatsapp(note)} target="_blank" rel="noreferrer">
            Send to myself on WhatsApp
          </a>
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input type="checkbox" className="size-6 accent-gold" checked={saved} onChange={(e) => setSaved(e.target.checked)} />
          I have saved my code
        </label>
      </section>
      {saved && (
        <section className="panel space-y-4">
          <h2 className="text-2xl font-bold">Now share your box</h2>
          <p className="text-mist">Friends use this link to leave gifts. Messages open at midnight on 1 January {year}, your time.</p>
          <ShareButtons slug={slug} />
          <Link href="/my-box" className="link inline-block py-2">
            Go to my box
          </Link>
        </section>
      )}
    </div>
  );
}
