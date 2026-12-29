"use client";

import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import "@/app/share.css";
import { music } from "@/lib/music";
import { MOOD_KEYS, MOODS, type Mood, type PosterOptions, type PosterSource } from "@/lib/poster/types";
import { copyText, mainLabel, nextStep, readPhone, savedText, saveFile, shareFile, type Choice, type Phone } from "@/lib/share";
import { whatsapp } from "@/lib/share-text";
import { Icon } from "./Icon";
import { Segments } from "./Segments";
import { Sheet } from "./Sheet";

type Spot = Choice["spot"];
type Picture = { file: File; spot: Spot; mood: Mood; small: string; took: number };

const TITLE = { box: "Share your wish box", card: "Share this card", thanks: "Thank everyone" };
const QUICK = 700; // Milliseconds for one picture. Slower phones draw only what is asked for.

let phone: Phone | undefined;
const never = () => () => {};
const ANY: Phone = { apple: false, inApp: false, shares: true, films: false };

const keyOf = (options: PosterOptions) => JSON.stringify(options);
const within = <T,>(ms: number, work: Promise<T>) =>
  new Promise<T>((done, fail) => {
    const timer = setTimeout(() => fail(new Error("too slow")), ms);
    work.then(done, fail).finally(() => clearTimeout(timer));
  });

async function makePicture(source: PosterSource, options: PosterOptions): Promise<Picture> {
  const { drawPoster, posterFile } = await import("@/lib/poster");
  const began = performance.now();
  const canvas = await drawPoster(source, options);
  const file = await posterFile(canvas);
  const small = document.createElement("canvas");
  small.width = 176;
  small.height = Math.round((176 * canvas.height) / canvas.width);
  const g = small.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(canvas, 0, 0, small.width, small.height);
  canvas.width = canvas.height = 0; // Phones have little memory for big pictures.
  return { file, spot: options.shape as Spot, mood: options.mood, small: small.toDataURL("image/jpeg", 0.8), took: performance.now() - began };
}

/** Draws the chosen picture. On a quick phone the other moods follow, so that they are there at once when tapped. */
function usePictures(source: PosterSource, options: PosterOptions, busy: boolean) {
  const [made, setMade] = useState<Record<string, Picture>>({});
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const done = useRef(new Set<string>());
  const key = keyOf(options);
  const others = made[key]?.took < QUICK && !busy ? MOOD_KEYS.map((mood) => keyOf({ ...options, mood })) : [];
  const next = [key, ...others].find((k) => !made[k] && !failed[k]);

  useEffect(() => {
    if (!next) return;
    let wanted = true;
    const draw = async () => {
      if (!wanted || done.current.has(next)) return;
      try {
        const picture = await within(20_000, makePicture(source, JSON.parse(next)));
        done.current.add(next);
        setMade((all) => ({ ...all, [next]: picture }));
      } catch {
        if (wanted) setFailed((all) => ({ ...all, [next]: true }));
      }
    };
    // One at a time, and never in the way of a tap. What is no longer wanted when its turn comes is skipped.
    const timer = setTimeout(() => (line.current = line.current.then(draw)), next === key ? 0 : 400);
    return () => {
      wanted = false;
      clearTimeout(timer);
    };
  }, [next, key, source]);

  return { made, picture: made[key] as Picture | undefined, failed: !!failed[key], retry: () => setFailed({}) };
}

/** Makes the video of the chosen picture while it is `wanted`. */
function useClip(source: PosterSource, options: PosterOptions, wanted: boolean, onFail: () => void) {
  const [clips, setClips] = useState<Record<string, File>>({});
  const [progress, setProgress] = useState({ key: "", percent: 0 });
  const key = keyOf(options);
  const clip = clips[key] as File | undefined;
  const fail = useEffectEvent(onFail);

  useEffect(() => {
    if (!wanted || clip) return;
    const stop = new AbortController();
    let shown = 0;
    const onProgress = (share: number) => {
      const percent = Math.min(99, Math.round(share * 100));
      if (percent === shown || stop.signal.aborted) return;
      shown = percent;
      setProgress({ key, percent });
    };
    import("@/lib/poster")
      .then(({ makeVideo }) => makeVideo(source, JSON.parse(key), { onProgress, signal: stop.signal }))
      .then((file) => !stop.signal.aborted && setClips((all) => Object.fromEntries([...Object.entries(all).slice(-2), [key, file]])))
      .catch(() => !stop.signal.aborted && fail());
    return () => stop.abort();
  }, [wanted, clip, key, source]);

  return { clip, percent: progress.key === key ? progress.percent : 0 };
}

/** The window for sending a picture or a video to WhatsApp. `caption` holds the link, `url` is the link alone. */
export function ShareStudio({ source: given, caption, url, start = "status", onClose }: { source: PosterSource; caption: string; url: string; start?: Spot; onClose: () => void }) {
  const [source] = useState(given); // A new gift arriving meanwhile must not redraw the picture.
  const card = source.kind === "card" ? source : null;
  const has = { names: !!(card?.to || card?.from), wish: !!card?.message.trim(), photo: !!card?.photo };
  const known = useSyncExternalStore(never, () => (phone ??= readPhone()), () => ANY);

  const [spot, setSpot] = useState<Spot>(start);
  const [mood, setMood] = useState<Mood>("midnight");
  // Everyone in the phone book can see a Status, so names on a card are left out there at first.
  const [names, setNames] = useState({ status: !card, chat: true });
  const [wish, setWish] = useState(has.wish);
  const [photo, setPhoto] = useState(false);
  const [video, setVideo] = useState(false);
  const [films, setFilms] = useState<boolean | null>(null);

  const [note, setNote] = useState<{ text: string; good?: boolean } | null>(null);
  const [byHand, setByHand] = useState("");
  const [late, setLate] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [cheers, setCheers] = useState(0);
  const [large, setLarge] = useState(false);
  const tapped = useRef(-Infinity);

  const options: PosterOptions = { shape: spot, mood, showNames: names[spot], showWish: wish, showPhoto: photo };
  const key = keyOf(options);
  const { made, picture, failed, retry } = usePictures(source, options, video);
  const { clip, percent } = useClip(source, options, video && !!picture, () => {
    setVideo(false);
    setFilms(false);
    setNote({ text: "The video did not work on this phone. Your picture is ready." });
  });

  // While the next picture is being drawn, the last one stays.
  const [shown, setShown] = useState({ now: key, before: "" });
  if (picture && shown.now !== key) setShown({ now: key, before: shown.now });
  const last = made[shown.now] as Picture | undefined;
  const drawn = !!last;

  useEffect(() => {
    if (!drawn || !known.films) return;
    let live = true;
    import("@/lib/poster")
      .then((poster) => poster.canMakeVideo())
      .catch(() => false)
      .then((can) => live && setFilms(can));
    return () => {
      live = false;
    };
  }, [drawn, known.films]);

  const able: Phone = { ...known, shares: known.shares && !blocked };
  const choice: Choice = { spot, video };
  const file = video ? clip : picture?.file;

  /** Any change makes the last message out of date. */
  const change = (then: () => void) => {
    setNote(null);
    setByHand("");
    setLate(false);
    then();
  };
  const copy = async (text: string, button: HTMLElement, message: string) => {
    if (await copyText(text, button)) setNote({ text: message, good: true });
    else setByHand(text);
  };
  const share = async (words: string) => {
    const end = await shareFile(file!, words, able.apple);
    setLate(end === "late" && !late);
    if (end === "sent") {
      setNote({ text: "Lovely. It is on its way.", good: true });
      setCheers((n) => n + 1);
    } else if (end === "failed" || (end === "late" && late)) {
      setBlocked(true);
      setNote({ text: `The share window did not open. Please save the ${video ? "video" : "picture"} instead.` });
    }
  };
  const save = () => {
    saveFile(file!);
    setNote({ text: savedText(able, choice), good: true });
  };
  const main = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (e.timeStamp - tapped.current < 800) return; // a double tap
    tapped.current = e.timeStamp;
    if (!able.shares) return save();
    // Both have to begin inside this tap. Copying goes first, because sharing uses the tap up.
    if (able.apple) void copy(caption, e.currentTarget, "The link is copied. Paste it as the caption.");
    void share(caption);
  };

  const quiet = "flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-2.5 transition-colors hover:bg-dusk disabled:opacity-60";
  return (
    <>
      <Sheet title={TITLE[source.kind]} onClose={onClose} className="share-sheet">
        <div className="share-body">
          <Segments label="Where to share" value={spot} options={[["status", "My Status"], ["chat", "A chat"]]} onPick={(to) => change(() => setSpot(to))} className="mr-13 shrink-0" />
          <div className="mt-3 flex min-h-49 flex-1 gap-3">
            <div className="share-stage min-w-0 flex-1">
              <div className="share-message shadow-xl shadow-night/60" data-spot={last?.spot ?? spot}>
                <div className={`share-frame bg-dusk ${picture || failed ? "" : "share-shimmer"}`}>
                  {[shown.before, shown.now].map((k) => made[k] && <Shot key={k} file={made[k].file} label={k === shown.now ? `Your picture, ${MOODS[mood]}. Tap to see it large.` : ""} onTap={() => setLarge(true)} />)}
                  {video && clip && <Clip key={key} file={clip} />}
                  {cheers > 0 && <Sparks key={`cheers${cheers}`} />}
                </div>
                <p className="share-caption">
                  {caption.replace(url, "").trim()} <span className="text-gold">{url.replace(/^https?:\/\//, "")}</span>
                </p>
              </div>
            </div>
            <Moods value={mood} made={made} options={options} onPick={(to) => change(() => setMood(to))} />
          </div>
          {(card || (known.films && films !== false)) && (
            <div className="mt-2 flex min-h-11 shrink-0 flex-wrap items-center justify-center gap-1.5">
              {films && (
                <Toggle on={video} name="Video with music" onTap={() => change(() => setVideo(!video))}>
                  <Icon name="music" className="-ml-0.5 mr-1.5 size-4.5" />
                  {has.photo ? "Video" : "Video with music"}
                </Toggle>
              )}
              {has.names && (
                <Toggle on={names[spot]} name="Show names" onTap={() => change(() => setNames({ ...names, [spot]: !names[spot] }))}>
                  Names
                </Toggle>
              )}
              {has.wish && (
                <Toggle on={wish} name="Show the wish" onTap={() => change(() => setWish(!wish))}>
                  Wish
                </Toggle>
              )}
              {has.photo && (
                <Toggle on={photo} name="Show the photo" onTap={() => change(() => setPhoto(!photo))}>
                  Photo
                </Toggle>
              )}
            </div>
          )}
          <div className="mt-2.5 shrink-0">
            {failed ? (
              <a className="btn w-full gap-2.5" href={whatsapp(caption)} target="_blank" rel="noreferrer">
                <Icon name="whatsapp" className="size-6" />
                Send the link instead
              </a>
            ) : video && !clip ? (
              <Making percent={percent} onStop={() => change(() => setVideo(false))} />
            ) : (
              <button type="button" className="btn w-full gap-2.5" disabled={!file} onClick={main}>
                <Icon name={able.shares ? "whatsapp" : "save"} className="size-6" />
                {late ? "Tap once more to share" : mainLabel(able, choice)}
              </button>
            )}
          </div>
          <div role="status" className="mt-1.5 flex min-h-11 shrink-0 items-center justify-center text-center text-[0.9375rem] leading-snug text-mist">
            {failed ? (
              <p>
                The picture could not be drawn.{" "}
                <button type="button" className="link min-h-11 px-1" onClick={retry}>
                  Try again
                </button>
              </p>
            ) : (
              <p className={note?.good ? "font-semibold text-gold" : ""}>{note?.text ?? nextStep(able, choice)}</p>
            )}
          </div>
          {byHand && <input readOnly value={byHand} aria-label="Press and hold this link to copy it" className="field mt-1 shrink-0 py-2 text-base" autoFocus onFocus={(e) => e.target.select()} />}
          <div className="-mb-1.5 flex min-h-11 shrink-0 flex-wrap items-center justify-center text-sm font-semibold">
            {able.shares && (
              <button
                type="button"
                className={quiet}
                disabled={!file}
                onClick={() => {
                  // On an iPhone a download hides in Files. The share window can put it in Photos.
                  if (!able.apple) return save();
                  setNote({ text: `Choose Save ${video ? "Video" : "Image"} to keep it in Photos.` });
                  void shareFile(file!, "", true);
                }}
              >
                <Icon name="save" />
                Save
              </button>
            )}
            <button type="button" className={quiet} onClick={(e) => void copy(url, e.currentTarget, "Link copied.")}>
              <Icon name="link" />
              Copy link
            </button>
            {spot === "chat" && !failed && (
              <a className={quiet} href={whatsapp(caption)} target="_blank" rel="noreferrer">
                Send only the link
              </a>
            )}
          </div>
        </div>
      </Sheet>
      {large && last && <Large file={last.file} onClose={() => setLarge(false)} />}
    </>
  );
}

function useFile(ref: React.RefObject<HTMLImageElement | null>, file: File) {
  useLayoutEffect(() => {
    const url = URL.createObjectURL(file);
    ref.current!.src = url;
    return () => URL.revokeObjectURL(url);
  }, [ref, file]);
}
/** A real picture of full size, so that it can also be pressed and held to save it. A tap shows it large. */
function Shot({ file, label, onTap }: { file: File; label: string; onTap: () => void }) {
  const ref = useRef<HTMLImageElement>(null);
  useFile(ref, file);
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault(); // Or the same key press would close the large picture again.
    onTap();
  };
  // eslint-disable-next-line @next/next/no-img-element -- it was just made on this phone, so there is nothing to optimise
  return <img ref={ref} alt={label} role={label ? "button" : undefined} tabIndex={label ? 0 : undefined} decoding="sync" className="share-in share-shot" onClick={onTap} onKeyDown={onKeyDown} />;
}
function Large({ file, onClose }: { file: File; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const image = useRef<HTMLImageElement>(null);
  useFile(image, file);
  useLayoutEffect(() => {
    const window = dialog.current!;
    window.showModal();
    return () => window.close();
  }, []);
  return (
    <dialog ref={dialog} aria-label="Your picture, large" className="share-large" onClose={(e) => !e.currentTarget.open && onClose()} onClick={() => dialog.current?.close()}>
      {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
      <img ref={image} alt="" />
      <button type="button" className="icon-btn absolute right-3 top-3 bg-night/75" aria-label="Close">
        <Icon name="close" />
      </button>
    </dialog>
  );
}

const SPARKS = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const far = 58 + ((i * 29) % 40);
  return { "--x": `${Math.cos(angle) * far}cqmin`, "--y": `${Math.sin(angle) * far}cqmin`, "--s": 0.6 + ((i * 7) % 5) / 6, animationDelay: `${(i % 3) * 0.05}s` };
});
/** One burst of gold when the picture is on its way. */
const Sparks = () => (
  <div className="share-sparks" aria-hidden="true">
    {SPARKS.map((style, i) => (
      <i key={i} style={style as React.CSSProperties} />
    ))}
  </div>
);

function Clip({ file }: { file: File }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [loud, setLoud] = useState(false);
  useLayoutEffect(() => {
    const video = ref.current!;
    const url = URL.createObjectURL(file);
    video.muted = true;
    video.src = url;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) video.play().catch(() => {});
    return () => {
      video.pause();
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
    };
  }, [file]);
  useEffect(() => {
    if (!loud) return;
    music.duck(true);
    return () => music.duck(false);
  }, [loud]);
  const round = "absolute bottom-1.5 flex size-11 cursor-pointer items-center justify-center rounded-full bg-night/75 text-cream";
  return (
    <>
      <video ref={ref} loop playsInline aria-label="Your video" className="share-in absolute inset-0 size-full object-cover" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <button type="button" className={`${round} left-1.5`} aria-label={playing ? "Pause" : "Play"} onClick={() => (playing ? ref.current!.pause() : ref.current!.play().catch(() => {}))}>
        <Icon name={playing ? "pause" : "play"} />
      </button>
      <button
        type="button"
        className={`${round} right-1.5`}
        aria-label={loud ? "Turn sound off" : "Turn sound on"}
        onClick={() => {
          ref.current!.muted = loud;
          setLoud(!loud);
        }}
      >
        <svg viewBox="0 0 24 24" className="icon" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4Z" fill="currentColor" />
          <path d={loud ? "M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" : "M16 9.500l5 5M21 9.500l-5 5"} />
        </svg>
      </button>
    </>
  );
}

function Moods({ value, made, options, onPick }: { value: Mood; made: Record<string, Picture>; options: PosterOptions; onPick: (mood: Mood) => void }) {
  const name = useId();
  return (
    <fieldset className="flex w-16 shrink-0 flex-col gap-1.5">
      <legend className="sr-only">Look of the picture</legend>
      {MOOD_KEYS.map((mood) => {
        // Not drawn yet with these choices? Then an earlier picture in this mood gives the best idea of it.
        const picture = made[keyOf({ ...options, mood })] ?? Object.values(made).findLast((one) => one.mood === mood);
        return (
          <label key={mood} className="relative flex min-h-11 flex-1 cursor-pointer flex-col">
            <input type="radio" name={name} className="peer sr-only" checked={value === mood} onChange={() => onPick(mood)} />
            <span className="relative min-h-0 flex-1 overflow-hidden rounded-xl ring-gold peer-checked:ring-3 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-gold">
              <svg viewBox="0 0 64 72" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true">
                {TILE[mood]}
              </svg>
              {/* eslint-disable-next-line @next/next/no-img-element -- drawn on this phone */}
              {picture && <img src={picture.small} alt="" className="share-in absolute inset-0 size-full object-cover" />}
            </span>
            <span className="pt-1 text-center text-sm leading-tight text-mist peer-checked:font-semibold peer-checked:text-gold">{MOODS[mood]}</span>
          </label>
        );
      })}
    </fieldset>
  );
}

const rays = (n: number) => Array.from({ length: n }, (_, i) => (360 / n) * i);
/** A first idea of each mood, until its picture has been drawn. */
const TILE: Record<Mood, React.ReactNode> = {
  midnight: (
    <>
      <path d="M0 0h64v72H0z" fill="#3a0f16" />
      <path d="M0 40h64v32H0z" fill="#1d0709" />
      <g stroke="#f6c453" strokeWidth="1.6" strokeLinecap="round">
        {rays(12).map((a) => (
          <path key={a} d="M42 18v-9" transform={`rotate(${a} 42 24)`} />
        ))}
      </g>
      <path d="M12 38h14q4 6 0 14H12q-4-8 0-14Z" fill="#ee8424" />
      <path d="M16 40h6q2 5 0 11h-6q-2-6 0-11Z" fill="#fff0b8" />
    </>
  ),
  golden: (
    <>
      <path d="M0 0h64v72H0z" fill="#d99a2b" />
      <path d="M0 0h64L0 72Z" fill="#f6c453" />
      <path d="M22 0h14L0 40V24Z" fill="#fff0b8" opacity=".8" />
      <path d="M64 30v16L38 72H24Z" fill="#8a4d08" opacity=".35" />
      <path d="m32 22 4 10 11 1-8 7 3 11-10-6-10 6 3-11-8-7 11-1Z" fill="#7a430a" />
    </>
  ),
  festive: (
    <>
      <path d="M0 0h64v72H0z" fill="#e8681a" />
      {[8, 20, 32, 44, 56].map((x, i) => (
        <circle key={x} cx={x} cy={[8, 13, 15, 13, 8][i]} r="7" fill={i % 2 ? "#c93a12" : "#ffd84a"} />
      ))}
      <path d="M32 26 46 40 32 58 18 40Z" fill="#fff4e0" />
      <path d="M32 26v32M18 40h28" stroke="#d8402f" strokeWidth="2" />
      <path d="M32 58q6 4 2 10" stroke="#fff4e0" strokeWidth="2" fill="none" strokeLinecap="round" />
    </>
  ),
  pearl: (
    <>
      <path d="M0 0h64v72H0z" fill="#fff6e6" />
      <rect x="7" y="7" width="50" height="58" rx="4" fill="none" stroke="#c08a35" strokeWidth="1.8" />
      {rays(8).map((a) => (
        <ellipse key={a} cx="32" cy="28" rx="3.4" ry="7" fill="#e2a336" transform={`rotate(${a} 32 36)`} />
      ))}
      <circle cx="32" cy="36" r="3.600" fill="#a86510" />
    </>
  ),
};

function Toggle({ on, name, onTap, children }: { on: boolean; name: string; onTap: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} aria-label={name} onClick={onTap} className={`flex min-h-11 cursor-pointer items-center rounded-full border px-3.5 text-sm font-semibold transition-colors ${on ? "border-gold bg-gold/20 text-cream" : "border-line text-mist hover:border-gold"}`}>
      {children}
    </button>
  );
}

/** Takes the place of the main button while a video is being made. */
function Making({ percent, onStop }: { percent: number; onStop: () => void }) {
  return (
    <div className="relative flex min-h-13 items-center overflow-hidden rounded-full border border-gold/60 bg-dusk pl-13 pr-1">
      <span className="absolute inset-0 origin-left bg-[#8a4d08] transition-transform duration-300" style={{ transform: `scaleX(${percent / 100})` }} aria-hidden="true" />
      <span role="progressbar" aria-label="Making your video" aria-valuenow={percent} className="relative flex-1 text-center text-lg font-semibold">
        Making your video {percent}%
      </span>
      <button type="button" className="icon-btn relative" aria-label="Stop and keep the picture" onClick={onStop}>
        <Icon name="close" />
      </button>
    </div>
  );
}
