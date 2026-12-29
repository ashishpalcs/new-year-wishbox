import { compose, PAGE, paintAll } from "./compose";
import { sheet } from "./paint";
import type { PosterOptions, PosterSource } from "./types";

export * from "./types";

/** Draws a finished picture. The size is 1080 by 1920 (status), 1080 by 1350 (chat) or 1000 by 525 (link). */
export async function drawPoster(source: PosterSource, options: PosterOptions): Promise<HTMLCanvasElement> {
  const { w, h } = PAGE[options.shape];
  const scale = options.shape === "link" ? 1000 / w : 1;
  const picture = await compose(source, options, scale, false);
  const g = sheet(w, h, scale);
  paintAll(g, picture);
  picture.free();
  return g.canvas;
}

/** A JPEG ready to be shared: under 500 kB, or under 90 kB for the preview of a link. */
export async function posterFile(canvas: HTMLCanvasElement): Promise<File> {
  const limit = canvas.width === 1000 ? 88_000 : 480_000;
  for (let quality = 0.92; ; quality -= 0.05) {
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality));
    if (!blob) throw new Error("The picture could not be saved.");
    if (blob.size <= limit || quality < 0.35) return new File([blob], "happy-new-year.jpg", { type: "image/jpeg" });
  }
}
export const canMakeVideo = async () => false;
export async function makeVideo(source: PosterSource, options: PosterOptions, run: { onProgress?: (share: number) => void; signal?: AbortSignal } = {}): Promise<File> {
  void source; void options; void run;
  throw new Error("not built yet");
}
