"use client";

import { useCallback, useMemo, useState } from "react";
import "@/app/media.css";
import { jpegSize } from "@/lib/photo";
import { Sheet } from "./Sheet";

type Source = string | Uint8Array<ArrayBuffer>;

/** A picture from an address, or from bytes through an address that lives only as long as the picture is shown. */
function Photo({ source, alt, ...rest }: Omit<React.ComponentProps<"img">, "src" | "ref"> & { source: Source }) {
  const show = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img || typeof source === "string") return;
      const url = URL.createObjectURL(new Blob([source], { type: "image/jpeg" }));
      img.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [source],
  );
  // eslint-disable-next-line @next/next/no-img-element -- a private photo must not pass through the image optimiser, which keeps copies
  return <img {...rest} ref={show} src={typeof source === "string" ? source : undefined} alt={alt} draggable={false} />;
}

/**
 * A photo on paper, which a tap shows large. It keeps its place while it loads: the box
 * is always 4 by 5, and a wide photo lies across the middle of it.
 */
export function PhotoPrint({ source, alt, className = "" }: { source: Source; alt: string; className?: string }) {
  const [seen, setSeen] = useState<{ source: Source; ratio: number }>(); // a ratio of 0 means it failed
  const [tries, setTries] = useState(0);
  const [large, setLarge] = useState(false);
  const known = useMemo(() => (typeof source === "string" ? null : jpegSize(source)), [source]);

  const ratio = seen?.source === source ? seen.ratio : undefined;
  const failed = ratio === 0;
  // Very long photos are cut to a pleasant shape here, and whole in the large view.
  const shape = Math.min(4 / 3, Math.max(3 / 4, ratio || (known ? known.width / known.height : 3 / 4)));
  return (
    <div className={`print ${className}`}>
      <button
        type="button"
        className="print-paper cursor-pointer"
        aria-label={failed ? `${alt} did not load. Try again` : `${alt}. Show it large`}
        onClick={() => {
          if (!failed) return setLarge(true);
          setSeen(undefined);
          setTries(tries + 1);
        }}
      >
        <span className="print-picture" style={{ width: `min(90cqw, ${105 * shape}cqw)`, aspectRatio: shape }}>
          {failed ? (
            <span className="flex h-full items-center justify-center p-2 text-center text-sm leading-snug">The photo did not load. Tap to try again.</span>
          ) : (
            <Photo
              key={tries}
              source={source}
              alt=""
              data-ready={!!ratio}
              onLoad={(e) => setSeen({ source, ratio: e.currentTarget.naturalWidth / e.currentTarget.naturalHeight || 1 })}
              onError={() => setSeen({ source, ratio: 0 })}
            />
          )}
        </span>
      </button>
      {large && (
        <Sheet title="Photo" onClose={() => setLarge(false)}>
          <Photo source={source} alt={alt} className="mx-auto max-h-[72dvh] max-w-full rounded-lg border-6 border-[#fffaf0] object-contain" />
        </Sheet>
      )}
    </div>
  );
}
