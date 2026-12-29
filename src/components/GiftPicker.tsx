import { GIFT_KEYS, GIFTS, type GiftType } from "@/lib/options";
import { Gift } from "./Gift";

export function GiftPicker({ value, onChange }: { value: GiftType; onChange: (g: GiftType) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">Pick a gift</legend>
      <div className="grid grid-cols-4 gap-2">
        {GIFT_KEYS.map((g) => (
          <label key={g} className="choice gift-hover flex-col px-1 py-2 text-center text-sm leading-tight">
            <input type="radio" name="gift" className="sr-only" checked={value === g} onChange={() => onChange(g)} />
            <Gift type={g} className="w-13" />
            {GIFTS[g]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
