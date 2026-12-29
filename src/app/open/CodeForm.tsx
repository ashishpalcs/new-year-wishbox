"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { enterCode } from "@/app/actions";
import { ErrorText, OFFLINE } from "@/components/ErrorText";

export function CodeForm() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="panel space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        start(async () => {
          try {
            const r = await enterCode(code);
            if (r) setError(r.error);
          } catch (err) {
            unstable_rethrow(err); // lets the redirect through
            setError(OFFLINE);
          }
        });
      }}
    >
      <label className="block">
        <span className="mb-2 block font-semibold">Private code</span>
        <input className="field uppercase tracking-wider placeholder:tracking-wider" value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXX-XXXX-XXXX" maxLength={40} required autoComplete="off" autoCapitalize="characters" spellCheck={false} />
      </label>
      {error && <ErrorText>{error}</ErrorText>}
      <button className="btn w-full" disabled={pending}>
        {pending ? "Checking…" : "Open my box"}
      </button>
    </form>
  );
}
