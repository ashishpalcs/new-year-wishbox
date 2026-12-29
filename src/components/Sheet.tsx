"use client";

import { useId, useLayoutEffect, useRef } from "react";
import { Icon } from "./Icon";

/** A window over the page. On phones it rises from the bottom edge. */
export function Sheet({ title, onClose, children, className = "" }: { title: string; onClose: () => void; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className={`sheet ${className}`}
      onClose={(e) => !e.currentTarget.open && onClose()}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      <div className="p-5 sm:p-7">
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id={id} className="pt-1.5 text-3xl">{title}</h2>
          <button type="button" className="icon-btn -mr-2" aria-label="Close" onClick={() => ref.current?.close()}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
