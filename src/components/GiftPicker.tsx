import { GIFT_KEYS, GIFTS, type GiftType } from "@/lib/options";
import { Gift } from "./Gift";

export function GiftPicker({ value, onChange }: { value: GiftType; onChange: (g: GiftType) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">Pick a gift</legend>
      <div className="grid grid-cols-4 gap-2">
        {GIFT_KEYS.map((g) => (
          <label
            key={g}
            className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-transparent px-1 py-2 text-center text-sm leading-tight hover:bg-dusk has-checked:border-gold has-checked:bg-dusk has-focus-visible:outline-3 has-focus-visible:outline-gold"
          >
            <input type="radio" name="gift" className="sr-only" checked={value === g} onChange={() => onChange(g)} />
            <Gift type={g} className="w-12" />
            {GIFTS[g]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
