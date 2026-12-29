/** An on and off switch with its label. */
export function Switch({ on, onChange, children }: { on: boolean; onChange: (on: boolean) => void; children: React.ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="flex min-h-11 cursor-pointer items-center gap-3 text-left" onClick={() => onChange(!on)}>
      <span className={`flex h-7 w-12 shrink-0 items-center rounded-full border px-0.5 transition-colors ${on ? "border-gold bg-gold" : "border-line bg-night"}`} aria-hidden="true">
        <span className={`size-5.5 rounded-full transition-transform ${on ? "translate-x-5 bg-night" : "bg-mist"}`} />
      </span>
      {children}
    </button>
  );
}
