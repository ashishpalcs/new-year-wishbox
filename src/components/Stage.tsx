"use client";

import { useLayoutEffect, useRef } from "react";
import { Icon } from "./Icon";
import { MusicButton } from "./MusicPlayer";

/** The whole screen for one card. The foot stays in reach while the middle scrolls. */
export function Stage({ label, title, foot, onClose, children }: { label: string; title?: string; foot?: React.ReactNode; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={label} className="stage" onClose={(e) => !e.currentTarget.open && onClose()}>
      <div className="stage-top mx-auto flex w-full max-w-3xl items-center justify-between px-3 py-1.5">
        <p className="px-2 font-semibold text-mist">{title}</p>
        <div className="flex">
          <MusicButton />
          <button type="button" className="icon-btn" aria-label="Close" onClick={() => ref.current?.close()}>
            <Icon name="close" className="size-6" />
          </button>
        </div>
      </div>
      <div className="stage-middle">
        <div className="m-auto w-full max-w-md px-5 py-4">{children}</div>
      </div>
      {foot && <div className="mx-auto w-full max-w-md px-5 py-2 [@media(min-height:44rem)]:pb-5 [@media(min-height:44rem)]:pt-3">{foot}</div>}
    </dialog>
  );
}
