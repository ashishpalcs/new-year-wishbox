import { savePreview } from "@/app/actions";
import { LIMITS, type Look } from "./options";
import type { PosterSource } from "./poster/types";

/** Draws the picture that WhatsApp shows above a link. Null when this phone cannot, and a ready-made one is used. */
export async function linkPreview(source: PosterSource) {
  try {
    const { drawPoster, posterFile } = await import("./poster");
    const canvas = await drawPoster(source, { shape: "link", mood: "midnight", showNames: true, showWish: false, showPhoto: false });
    const bytes = new Uint8Array(await (await posterFile(canvas)).arrayBuffer());
    canvas.width = canvas.height = 0; // gives the memory back at once
    return bytes.length <= LIMITS.previewBytes ? bytes : null;
  } catch {
    return null;
  }
}

/** For the signed-in owner's box. Runs quietly in the background. */
export async function sendBoxPreview({ slug, look, name, year, unlocked }: { slug: string; look: Look; name: string; year: number; unlocked: boolean }) {
  const bytes = await linkPreview({ kind: "box", look, name, year, lights: 9, open: unlocked });
  if (bytes) await savePreview(slug, bytes).catch(() => {});
}
