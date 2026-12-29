import { AudioBufferSource, BufferTarget, CanvasSource, Mp4OutputFormat, Output, Quality } from "mediabunny";
import { renderSong } from "../music";
import { compose, type Picture } from "./compose";
import { soundWorks, videoCodec } from "./encoder";
import { END, film, STILL } from "./film";
import { free, grain, sheet, type Ctx } from "./paint";
import type { Part } from "./stage";
import type { PosterOptions, PosterSource } from "./types";

/** `sound` is false when this phone cannot record music into a video. */
export type Video = File & { sound: boolean };
export type Run = { onProgress?: (share: number) => void; signal?: AbortSignal };

const SCALE = 2 / 3;
/** A box is on its way from the first frame, so the first lanterns are already up in the picture that WhatsApp shows. */
const START = { box: 1, thanks: 1, card: 0 };

/** Lets the page answer taps between two frames. Timers would do too, but they crawl in a hidden tab. */
const breathe = () =>
  new Promise<void>((done) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      done();
    };
    port2.postMessage(0);
  });

/** Paints the moments of a picture. Parts that have arrived are painted together once and then only copied. */
function projector({ parts, w, h }: Picture) {
  const stack: (Part | Ctx)[] = [...parts];
  const isLayer = (item?: Part | Ctx): item is Ctx => !!item && "canvas" in item;
  // Parts that drift take `rest` as their third argument. All others stand still once they have arrived.
  const arrived = (part: Part, t: number) => part.draw.length < 3 && (!part.at || t >= part.at[1]);
  let gone = false;
  /** Paints one more part on a layer that keeps it, or joins two layers. False when there is nothing left to do. */
  const bake = (t: number) => {
    for (let i = 0; i < stack.length; i++) {
      const item = stack[i];
      const below = stack[i - 1];
      if (isLayer(item)) {
        if (!isLayer(below)) continue;
        below.drawImage(item.canvas, 0, 0, w, h);
        free(item.canvas);
        stack.splice(i, 1);
        return true;
      }
      if (!arrived(item, t)) continue;
      const layer = isLayer(below) ? below : sheet(w, h, SCALE);
      item.draw(layer, 1, 0);
      if (layer === below) stack.splice(i, 1);
      else stack[i] = layer;
      if (!i) grain(layer, w, h, 0.02);
      return true;
    }
    return false;
  };
  return {
    /** Paints everything that never moves. This takes the longest, so the page may breathe in between. */
    async warm() {
      while (!gone && bake(0)) await breathe();
    },
    paint(g: Ctx, t: number) {
      while (bake(t));
      const left = Math.max(0, STILL - t);
      const rest = left < 1.5 ? (-left * left) / 3 : 0.75 - left;
      for (const item of stack) {
        if (isLayer(item)) g.drawImage(item.canvas, 0, 0, w, h);
        else item.draw(g, item.at ? Math.min(1, Math.max(0, (t - item.at[0]) / (item.at[1] - item.at[0]))) : 1, rest);
      }
    },
    free() {
      gone = true;
      for (const item of stack) if (isLayer(item)) free(item.canvas);
    },
  };
}

/** The music for a video, softly ending with it. */
async function songFor(key: string, seconds: number): Promise<AudioBuffer> {
  const song = await renderSong(key, seconds);
  const [fadeIn, fadeOut] = [0.04 * song.sampleRate, 1.3 * song.sampleRate];
  for (let channel = 0; channel < song.numberOfChannels; channel++) {
    const data = song.getChannelData(channel);
    for (let i = 0; i < fadeIn; i++) data[i] *= i / fadeIn;
    for (let i = 0; i < fadeOut; i++) data[data.length - 1 - i] *= i / fadeOut;
  }
  return song;
}

export async function record(source: PosterSource, options: PosterOptions, { onProgress, signal }: Run): Promise<Video> {
  /** Waits for a step, but not after a stop, and not for ever: some phones' encoders just fall silent. */
  const step = <T>(work: Promise<T>, seconds = 20) =>
    new Promise<T>((done, fail) => {
      const stop = () => end(() => fail(signal!.reason));
      const timer = setTimeout(() => end(() => fail(new Error("The video took too long."))), seconds * 1000);
      const end = (then: () => void) => {
        clearTimeout(timer);
        signal?.removeEventListener("abort", stop);
        then();
      };
      if (signal?.aborted) stop();
      else signal?.addEventListener("abort", stop);
      work.then((value) => end(() => done(value)), (error) => end(() => fail(error)));
    });

  const codec = await step(videoCodec(), 25);
  if (!codec) throw new Error("This phone cannot make videos.");
  const begin = START[source.kind];
  const seconds = END - begin;
  const key = source.kind === "card" ? source.card.song : "bells";
  let sound = key !== "none" && (await step(soundWorks()));

  const composing = compose(source, options, SCALE, film(SCALE));
  const picture = await step(composing, 30).catch((error) => {
    composing.then((late) => late.free(), () => {});
    throw error;
  });
  onProgress?.(0.04);
  // The music is worked out while the pictures are drawn. Better a silent video than none.
  const song = sound ? songFor(key, seconds).catch(() => null) : null;
  const reel = projector(picture);
  const g = sheet(picture.w, picture.h, SCALE);
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });
  try {
    const frames = new CanvasSource(g.canvas, { codec: "avc", fullCodecString: codec, quality: new Quality({ bitrate: 3_500_000 }), keyFrameInterval: 2 });
    output.addVideoTrack(frames);
    const music = sound ? new AudioBufferSource({ codec: "aac", quality: new Quality({ bitrate: 128_000 }) }) : null;
    if (music) output.addAudioTrack(music);
    await step(output.start());
    await step(reel.warm(), 40);

    let finished = false;
    let rate = 30;
    let started = 0;
    for (let now = 0; now < seconds - 0.001; ) {
      // A slow phone gets fewer pictures a second instead of a long wait.
      const pace = now > 0.7 ? (performance.now() - started) / 1000 / now : 0;
      rate = Math.min(rate, pace > 4 ? 15 : pace > 2.6 ? 20 : 30);
      const length = 1 / rate;
      const t = begin + now;
      if (!finished) reel.paint(g, t);
      finished = t >= STILL;
      await step(frames.add(now, Math.min(length, seconds - now)));
      started ||= performance.now(); // The first picture takes longer than all others.
      now += length;
      onProgress?.(0.04 + 0.93 * Math.min(1, now / seconds));
      await step(breathe());
    }
    frames.close();
    if (music) {
      const made = await step(Promise.race([song, new Promise<null>((done) => setTimeout(() => done(null), 15_000))]));
      sound = !!made;
      await step(music.add(made ?? new AudioBuffer({ length: 44100, sampleRate: 44100, numberOfChannels: 2 })));
      music.close();
    }
    await step(output.finalize(), 30);
    const file = new File([output.target.buffer!], "happy-new-year.mp4", { type: "video/mp4" });
    onProgress?.(1);
    return Object.assign(file, { sound });
  } catch (error) {
    // Not awaited: an encoder that hangs would hang here too.
    if (output.state !== "finalized" && output.state !== "canceled") output.cancel().catch(() => {});
    throw error;
  } finally {
    reel.free();
    picture.free();
    free(g.canvas);
  }
}
