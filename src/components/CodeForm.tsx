"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { enterCode } from "@/app/actions";
import { useEarlyText, useReady } from "@/lib/early";
import { freshPage, keepMine, useMine } from "@/lib/phone";
import { ErrorText, OFFLINE } from "./ErrorText";
import { Icon } from "./Icon";

const never = () => () => {};
let link: string | undefined;
/** The part after # in the link that owners send to themselves. It never leaves the phone by itself. */
const codeInLink = () => (link ??= decodeURIComponent(location.hash.slice(1)).slice(0, 20));

export function CodeForm() {
  const given = useSyncExternalStore(never, codeInLink, () => "");
  const mine = useMine();
  const [typed, setTyped] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const code = typed ?? given;
  const ready = useReady();
  const field = useEarlyText(code, setTyped);

  // Out of the address bar, where it could be seen or shared by mistake.
  useEffect(() => {
    if (location.hash) history.replaceState(null, "", location.pathname);
  }, []);

  const enter = (value: string) =>
    start(async () => {
      setError("");
      try {
        const r = await enterCode(value);
        if (!r.ok) return setError(r.error);
        keepMine({ slug: r.slug, code: r.code, name: r.name, year: r.year });
        freshPage("/my-box");
        await new Promise(() => {});
      } catch {
        setError(OFFLINE);
      }
    });

  return (
    <div className="space-y-4">
      {mine.map((box) => (
        <button key={box.slug} type="button" className="panel flex w-full cursor-pointer items-center justify-between gap-3 py-4 text-left text-lg font-semibold hover:bg-dusk" disabled={pending} onClick={() => enter(box.code)}>
          <span className="min-w-0 break-words">{box.name}&rsquo;s wish box</span>
          <Icon name="next" className="text-gold" />
        </button>
      ))}
      <form
        className="panel space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          enter(code);
        }}
      >
        <label className="block">
          <span className="mb-2 block font-semibold">Private code</span>
          <input ref={field} className="field uppercase tracking-wider placeholder:tracking-wider" value={code} onChange={(e) => setTyped(e.target.value)} placeholder="XXXX-XXXX-XXXX" maxLength={40} required autoComplete="off" autoCapitalize="characters" spellCheck={false} />
        </label>
        {error && <ErrorText>{error}</ErrorText>}
        <button className="btn w-full" disabled={pending || !ready}>
          {pending ? "Opening…" : "Open my box"}
        </button>
      </form>
    </div>
  );
}
