/** One choice from a short list. Used instead of a menu, whose colours belong to the browser. */
export function Chips<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: [T, string][]; onPick: (value: T) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([key, text]) => (
          <label key={key} className="relative flex min-h-11 cursor-pointer items-center rounded-full border border-line px-3.5 text-sm transition-colors hover:border-gold has-checked:border-gold has-checked:bg-gold has-checked:text-night has-focus-visible:outline-3 has-focus-visible:outline-gold">
            <input type="radio" name={label} className="sr-only" checked={value === key} onChange={() => onPick(key)} />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
