"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import type { ShareTarget } from "@/components/ShareStudio";
import { LoadNote, useLoaded } from "@/lib/load";
import type { PosterSource } from "@/lib/poster/types";

const loadStudio = () => import("@/components/ShareStudio").then((m) => m.ShareStudio);

/** Adds a received wish card straight to WhatsApp Status or Instagram Story. Hidden when printing. */
export function ShareWishButton({ source, caption }: { source: Extract<PosterSource, { kind: "card" }>; caption: string }) {
  const [sharing, setSharing] = useState<ShareTarget | null>(null);
  const studio = useLoaded(loadStudio);
  const ShareStudio = studio.value;

  const open = (target: ShareTarget) => {
    setSharing(target);
    void studio.open();
  };

  return (
    <div className="book-buttons mt-3 flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => open("status")}
        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#4a1019]/25 bg-[#fffdf8] px-3 text-sm font-semibold text-[#4a1019] hover:border-[#8a4d08] hover:bg-[#f6c453]/25"
      >
        <Icon name="status" className="size-4 text-[#8a4d08]" />
        WA Status
      </button>
      <button
        type="button"
        onClick={() => open("story")}
        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#4a1019]/25 bg-[#fffdf8] px-3 text-sm font-semibold text-[#4a1019] hover:border-[#8a4d08] hover:bg-[#f6c453]/25"
      >
        <Icon name="instagram" className="size-4 text-[#8a4d08]" />
        Insta Story
      </button>
      {sharing && !ShareStudio && <LoadNote state={studio.state} />}
      {sharing && ShareStudio && (
        <ShareStudio
          source={source}
          caption={`${caption} ${location.origin}`}
          url={location.origin}
          start={sharing}
          defaultWish
          onClose={() => setSharing(null)}
        />
      )}
    </div>
  );
}
