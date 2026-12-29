import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { Defs } from "@/components/art/defs";

/** The text of an svg drawing, with the shared colours it needs. */
function markup(art: React.ReactNode, grid: [number, number], width: number, height: number) {
  const holder = document.createElement("div");
  const root = createRoot(holder);
  flushSync(() =>
    root.render(
      <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${grid[0]} ${grid[1]}`} width={width} height={height} preserveAspectRatio="none">
        <defs>
          <Defs />
        </defs>
        {art}
      </svg>,
    ),
  );
  const text = new XMLSerializer().serializeToString(holder.firstElementChild!);
  root.unmount();
  return text;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((done, fail) => {
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = () => fail(new Error("A drawing did not load."));
    image.src = src;
  });
}

const kept = new Map<string, Promise<HTMLImageElement>>();
/**
 * Turns one of the site's drawings into an image for the canvas. `key` names the
 * drawing, so that changing the mood or the shape does not draw it again.
 */
export async function drawing(key: string, art: React.ReactNode, grid: [number, number], width: number, height: number): Promise<HTMLImageElement> {
  const name = `${key} ${Math.round(width)} ${Math.round(height)}`;
  let image = kept.get(name);
  if (!image) {
    await null; // React must not draw while it is still busy with the page.
    image = loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup(art, grid, Math.round(width), Math.round(height)))}`);
    kept.set(name, image);
    image.catch(() => kept.delete(name));
    if (kept.size > 24) kept.delete(kept.keys().next().value!);
  }
  return image;
}
