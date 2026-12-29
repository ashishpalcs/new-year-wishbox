/** What this browser can really encode. Asked once, with a tiny trial, because many phones promise more than they do. */

const wait = (ms: number) => new Promise<null>((done) => setTimeout(() => done(null), ms));

const setup = (codec: string): VideoEncoderConfig => ({ codec, width: 720, height: 1280, framerate: 30, bitrate: 3_500_000, avc: { format: "avc" } });

async function tryVideo(codec: string): Promise<boolean> {
  if (!(await VideoEncoder.isConfigSupported(setup(codec))).supported) return false;
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 1280;
  const g = canvas.getContext("2d")!;
  let bytes = 0;
  let described = false;
  let failed = false;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      bytes += chunk.byteLength;
      described ||= !!meta?.decoderConfig?.description;
    },
    error: () => (failed = true),
  });
  try {
    encoder.configure(setup(codec));
    for (let i = 0; i < 3; i++) {
      g.fillStyle = ["#1d0709", "#f6c453", "#d8402f"][i];
      g.fillRect(i * 90, 0, 720, 1280);
      const frame = new VideoFrame(canvas, { timestamp: (i * 1e6) / 30, duration: 1e6 / 30 });
      encoder.encode(frame, { keyFrame: i === 0 });
      frame.close();
    }
    await encoder.flush();
    return !failed && bytes > 0 && described;
  } finally {
    if (encoder.state !== "closed") encoder.close();
    canvas.width = canvas.height = 0;
  }
}

let video: Promise<string | null> | undefined;
/** The kind of H.264 that works here, or null. */
export function videoCodec(): Promise<string | null> {
  return (video ??= (async () => {
    if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") return null;
    // High, Main and Baseline. Safari stalls on High, so there the plainest goes first.
    const kinds = ["avc1.64001f", "avc1.4d401f", "avc1.42e01f"];
    if (/apple/i.test(navigator.vendor)) kinds.reverse();
    const trials = async () => {
      for (const kind of kinds) if (await tryVideo(kind).catch(() => false)) return kind;
      return null;
    };
    return Promise.race([trials(), wait(20_000)]);
  })().catch(() => null));
}

async function trySound(): Promise<boolean> {
  const config: AudioEncoderConfig = { codec: "mp4a.40.2", sampleRate: 44100, numberOfChannels: 2, bitrate: 128_000 };
  if (!(await AudioEncoder.isConfigSupported(config)).supported) return false;
  let bytes = 0;
  let failed = false;
  const encoder = new AudioEncoder({ output: (chunk) => void (bytes += chunk.byteLength), error: () => (failed = true) });
  try {
    encoder.configure(config);
    const data = new AudioData({ format: "f32-planar", sampleRate: 44100, numberOfChannels: 2, numberOfFrames: 8820, timestamp: 0, data: new Float32Array(17640) });
    encoder.encode(data);
    data.close();
    await encoder.flush();
    return !failed && bytes > 0;
  } finally {
    if (encoder.state !== "closed") encoder.close();
  }
}

let sound: Promise<boolean> | undefined;
export function soundWorks(): Promise<boolean> {
  return (sound ??= (async () => {
    if (typeof AudioEncoder === "undefined" || typeof AudioData === "undefined" || typeof OfflineAudioContext === "undefined") return false;
    return !!(await Promise.race([trySound(), wait(8000)]));
  })().catch(() => false));
}
