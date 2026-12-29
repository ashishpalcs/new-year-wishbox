/** Two to four views of the same thing, one at a time. */
export function Segments<T extends string>({ label, value, options, onPick, className = "" }: { label: string; value: T; options: [T, string][]; onPick: (value: T) => void; className?: string }) {
  return (
    <div role="group" aria-label={label} className={`grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-night p-1 ${className}`}>
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={value === key} className={`min-h-11 cursor-pointer rounded-full px-2 font-semibold transition-colors ${value === key ? "bg-gold text-night" : "text-cream hover:bg-dusk"}`} onClick={() => onPick(key)}>
          {text}
        </button>
      ))}
    </div>
  );
}
