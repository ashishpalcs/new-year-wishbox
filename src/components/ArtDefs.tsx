import { Defs } from "./art/defs";

/** Rendered once, in the layout, for every drawing on the page. */
export function ArtDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        <Defs />
      </defs>
    </svg>
  );
}
