"use client";

import { useLayoutEffect, useState, useTransition } from "react";
import { changeBox, deleteBox, enterCode, leaveBox, newPrivateCode } from "@/app/actions";
import { BoxFields, type BoxDetails } from "@/components/BoxFields";
import { ErrorText, OFFLINE } from "@/components/ErrorText";
import { Icon, type IconName } from "@/components/Icon";
import { SaveCode } from "@/components/SaveCode";
import { Sheet } from "@/components/Sheet";
import { forgetMine, freshPage, keepMine, remember, useMine } from "@/lib/phone";

type View = "list" | "look" | "code" | "renew" | "leave" | "delete";
const TITLES: Record<View, string> = { list: "Box settings", look: "Change my box", code: "My private code", renew: "Make a new code", leave: "Sign out", delete: "Delete my box" };

export function Settings({ slug, year, box, onChanged }: { slug: string; year: number; box: BoxDetails; onChanged: (box: BoxDetails) => void }) {
  const [view, setView] = useState<View | null>(null);
  useLayoutEffect(() => () => setView(null), []);
  return (
    <>
      <button type="button" className="link min-h-11 px-2" onClick={() => setView("list")}>
        Box settings
      </button>
      {view && (
        <Sheet title={TITLES[view]} onClose={() => setView(null)}>
          <Views view={view} go={setView} slug={slug} year={year} box={box} onChanged={onChanged} />
        </Sheet>
      )}
    </>
  );
}

function Views({ view, go, slug, year, box, onChanged }: { view: View; go: (view: View | null) => void; slug: string; year: number; box: BoxDetails; onChanged: (box: BoxDetails) => void }) {
  const mine = useMine();
  const code = mine.find((b) => b.slug === slug)?.code;
  const others = mine.filter((b) => b.slug !== slug);
  const [draft, setDraft] = useState(box);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  /** Runs one request at a time and shows what went wrong. */
  const run = (work: () => Promise<string | void>) =>
    start(async () => {
      setError("");
      try {
        const problem = await work();
        if (problem) setError(problem);
      } catch {
        setError(OFFLINE);
      }
    });
  /** Keeps the button waiting until the new page is there. */
  const leaveFor = (path: string) => {
    freshPage(path);
    return new Promise<void>(() => {});
  };
  const wrong = error && <ErrorText>{error}</ErrorText>;

  if (view === "list") {
    const row = (to: View, icon: IconName, label: string) => (
      <button type="button" className="flex min-h-13 w-full cursor-pointer items-center gap-4 rounded-xl px-3 text-left text-lg hover:bg-dusk" onClick={() => go(to)}>
        <Icon name={icon} className="text-gold" />
        {label}
      </button>
    );
    return (
      <div className="-mx-3">
        {row("look", "pen", "Change my box")}
        {row(code ? "code" : "renew", "lock", code ? "Show my private code" : "Make a new private code")}
        {others.map((b) => (
          <button
            key={b.slug}
            type="button"
            disabled={pending}
            className="flex min-h-13 w-full cursor-pointer items-center gap-4 rounded-xl px-3 text-left text-lg hover:bg-dusk"
            onClick={() =>
              run(async () => {
                const r = await enterCode(b.code);
                if (!r.ok) return r.error;
                await leaveFor("/my-box");
              })
            }
          >
            <Icon name="next" className="text-gold" />
            <span className="min-w-0 break-words">Open {b.name}&rsquo;s wish box</span>
          </button>
        ))}
        {row("leave", "back", "Sign out on this phone")}
        {row("delete", "trash", "Delete my box")}
        <div className="px-3">{wrong}</div>
      </div>
    );
  }

  if (view === "look") {
    return (
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            const r = await changeBox(draft);
            if (!r.ok) return r.error;
            if (code) keepMine({ slug, code, name: r.name, year });
            onChanged({ name: r.name, greeting: r.greeting, look: r.look });
            go(null);
          });
        }}
      >
        <BoxFields value={draft} onChange={setDraft} />
        {wrong}
        <button className="btn w-full" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
      </form>
    );
  }

  if (view === "code" && code) {
    return (
      <>
        <SaveCode code={code} />
        <button type="button" className="link mx-auto mt-3 block min-h-11 px-3" onClick={() => go("renew")}>
          Make a new code
        </button>
      </>
    );
  }

  if (view === "renew" || view === "code") {
    return (
      <div className="space-y-4">
        <p className="text-mist">Your old code will stop working, also on other phones. Do this if someone else has seen it, or if it is lost.</p>
        {wrong}
        <button
          type="button"
          className="btn w-full"
          disabled={pending}
          onClick={() =>
            run(async () => {
              const r = await newPrivateCode();
              if (!r.ok) return r.error;
              keepMine({ slug, code: r.code, name: box.name, year });
              go("code");
            })
          }
        >
          {pending ? "One moment…" : "Make a new code"}
        </button>
      </div>
    );
  }

  const goodbye = view === "delete";
  return (
    <div className="space-y-4">
      <p className="text-mist">
        {goodbye
          ? "This deletes your box and every wish in it, for ever. Nobody can bring them back."
          : "You will need your private code to get back in. This phone will forget it."}
      </p>
      {code && !goodbye && <SaveCode code={code} />}
      {wrong}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className="btn-quiet"
          disabled={pending}
          onClick={() =>
            run(async () => {
              const r = goodbye ? await deleteBox() : await leaveBox();
              if (!r.ok) return r.error;
              forgetMine(slug);
              remember(`count_${slug}`, null);
              await leaveFor("/");
            })
          }
        >
          {pending ? "One moment…" : goodbye ? "Delete it" : "Sign out"}
        </button>
        <button type="button" className="btn min-h-12 px-3 py-1" onClick={() => go(null)}>
          {goodbye ? "Keep my box" : "Stay"}
        </button>
      </div>
    </div>
  );
}
