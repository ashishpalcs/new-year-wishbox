import { compose, PAGE, paintAll } from "./compose";
import { sheet } from "./paint";
import type { PosterOptions, PosterSource } from "./types";
import type { Run, Video } from "./video";

export * from "./types";

/** Draws a finished picture. The size is 1080 by 1920 (status), 1080 by 1350 (chat) or 1000 by 525 (link). */
export async function drawPoster(source: PosterSource, options: PosterOptions): Promise<HTMLCanvasElement> {
  const { w, h } = PAGE[options.shape];
  const scale = options.shape === "link" ? 1000 / w : 1;
  const picture = await compose(source, options, scale, null);
  const g = sheet(w, h, scale);
  paintAll(g, picture);
  picture.free();
  return g.canvas;
}

/** A JPEG ready to be shared: under 500 kB, or under 90 kB for the preview of a link. */
export async function posterFile(canvas: HTMLCanvasElement): Promise<File> {
  const link = canvas.width === 1000;
  const limit = link ? 88_000 : 480_000;
  // Saving takes long on slow phones: start where most pictures fit at once.
  let quality = link ? 0.76 : 0.88;
  for (;;) {
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality));
    if (!blob) throw new Error("The picture could not be saved.");
    if (blob.size <= limit || quality < 0.35) return new File([blob], "happy-new-year.jpg", { type: "image/jpeg" });
    quality -= blob.size > limit * 1.2 ? 0.12 : 0.05;
  }
}

/** True when this phone has just shown that it can record a video. False on any doubt. */
export const canMakeVideo = (): Promise<boolean> => import("./encoder").then((e) => e.videoCodec()).then(Boolean, () => false);
/** True when a video can also have music. If not, videos are silent. */
export const canHaveSound = (): Promise<boolean> => import("./encoder").then((e) => e.soundWorks()).catch(() => false);

/** A video of about 11 seconds that ends as the picture of `drawPoster`: 720 by 1280 (status) or 720 by 900 (chat). */
export async function makeVideo(source: PosterSource, options: PosterOptions, run: Run = {}): Promise<Video> {
  const { record } = await import("./video");
  return record(source, options, run);
}
