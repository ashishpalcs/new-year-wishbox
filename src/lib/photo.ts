import { LIMITS } from "./options";

/*
 * Photos are made small on the sender's phone and checked again on the server, which
 * imports this file too: nothing here may touch `window` until a function is called.
 */

/** Reads a JPEG's header part by part, up to where the picture begins. Null when it does not read like one. */
function header(bytes: Uint8Array) {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const parts = new Set<number>();
  let width = 0;
  let height = 0;
  for (let at = 2; at + 4 <= bytes.length && !parts.has(PICTURE); ) {
    if (bytes[at] !== 0xff) return null;
    const kind = bytes[at + 1];
    if (kind === 0xff) {
      at++; // filling
      continue;
    }
    const length = (bytes[at + 2] << 8) | bytes[at + 3];
    if (length < 2 || at + 2 + length > bytes.length) return null;
    if (kind >= 0xc0 && kind <= 0xc2) {
      // The size, in a normal or progressive picture with 8 bits, in grey or in colour.
      const colours = bytes[at + 9];
      if (width || length !== 8 + 3 * colours || bytes[at + 4] !== 8 || (colours !== 1 && colours !== 3)) return null;
      height = (bytes[at + 5] << 8) | bytes[at + 6];
      width = (bytes[at + 7] << 8) | bytes[at + 8];
      if (!width || !height) return null;
    } else if (![TABLES, CODES, PICTURE, 0xdd, 0xfe].includes(kind) && (kind < 0xe0 || kind > 0xef)) return null;
    parts.add(kind);
    at += 2 + length;
  }
  return { width, height, whole: !!width && [TABLES, CODES, PICTURE].every((p) => parts.has(p)) };
}
const TABLES = 0xdb;
const CODES = 0xc4;
const PICTURE = 0xda;

/** The size in the header, so that absurd ones can be refused before anyone opens the picture. */
export function jpegSize(bytes: Uint8Array): { width: number; height: number } | null {
  const found = header(bytes);
  return found?.width ? { width: found.width, height: found.height } : null;
}

/** Strict, because the server uses it on files from strangers: everything a picture needs, in order, and an end. */
export function isJpeg(bytes: Uint8Array): boolean {
  return !!header(bytes)?.whole && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
}

const SIDES = [800, 640, 480, 360];
const QUALITIES = [0.86, 0.78, 0.68, 0.56, 0.44];
const GOOD_SIZE = 100_000;

/**
 * Redraws any picture this browser can show as a small JPEG: at most 800 px a side, the
 * right way up, about 90 kB, and without the place and time that phones write into photos.
 */
export async function shrinkPhoto(file: Blob): Promise<Uint8Array<ArrayBuffer>> {
  if (file.type && !file.type.startsWith("image/")) throw new Error("This file is not a photo.");
  const url = URL.createObjectURL(file);
  const canvas = document.createElement("canvas");
  // An <img> and not `createImageBitmap`: Safari forgets the camera's rotation there, and
  // Chrome needs twice the memory. This way the photo is only unpacked while it is drawn small.
  const photo = new Image();
  try {
    await new Promise((done, fail) => {
      photo.onload = done;
      photo.onerror = () => fail(new Error("This photo cannot be read."));
      photo.src = url;
    });
    const long = Math.max(photo.naturalWidth, photo.naturalHeight);
    if (!long) throw new Error("This photo has no size.");

    for (const side of SIDES) {
      if (side !== SIDES[0] && side >= long) continue;
      const scale = Math.min(1, side / long);
      canvas.width = Math.max(1, Math.round(photo.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(photo.naturalHeight * scale));
      const g = canvas.getContext("2d")!;
      g.imageSmoothingQuality = "high";
      g.drawImage(photo, 0, 0, canvas.width, canvas.height);
      // A phone that runs out of memory draws nothing, and says nothing.
      if (!g.getImageData(0, 0, canvas.width, canvas.height).data.some((n, i) => i % 4 === 3 && n)) throw new Error("This photo is too big for this phone.");
      g.globalCompositeOperation = "destination-over";
      g.fillStyle = "#fff";
      g.fillRect(0, 0, canvas.width, canvas.height);

      for (const quality of QUALITIES) {
        const small = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality));
        if (!small) throw new Error("This photo cannot be saved.");
        const last = quality === QUALITIES[QUALITIES.length - 1];
        if (small.size <= (last ? LIMITS.photoBytes : GOOD_SIZE)) return new Uint8Array(await small.arrayBuffer());
      }
    }
    throw new Error("This photo stays too big.");
  } finally {
    // Phones have little memory, so nothing of the original stays.
    URL.revokeObjectURL(url);
    photo.removeAttribute("src");
    canvas.width = canvas.height = 0;
  }
}
