"use client";

import { useState, useTransition } from "react";
import { deleteCard } from "@/app/actions";
import { dropCard } from "@/lib/phone";
import { ErrorText } from "./ErrorText";

/** Takes a card back that was sent by its link. Only the phone that made it knows the card's id. */
export function DeleteCard({ slug, id, onDeleted }: { slug: string; id: string; onDeleted: () => void }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <>
      <button
        type="button"
        className="link min-h-11 px-2"
        disabled={pending}
        onClick={() => {
          if (!asking) return setAsking(true);
          setError("");
          start(async () => {
            try {
              const r = await deleteCard(slug, id);
              if (!r.ok) return setError(r.error);
              dropCard(slug);
              onDeleted();
            } catch {
              setError("No signal. Try again in a moment.");
            }
          });
        }}
      >
        {pending ? "Deleting…" : asking ? "Yes, delete it for everyone" : "Delete this card"}
      </button>
      {error && <ErrorText>{error}</ErrorText>}
    </>
  );
}
