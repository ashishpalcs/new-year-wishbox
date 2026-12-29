import { useCallback, useSyncExternalStore } from "react";
import { firstCard } from "./card-tools";
import { GIFTS, readCard, type Card, type GiftType } from "./options";
import { newId, recall, remember, toBytes, toText } from "./phone";

/** A gift or card being made. It survives a reload, a phone call and a closed tab. */
export type Draft = {
  /** Kept while trying to send, so the same gift can never arrive twice. */
  id: string;
  step: number;
  type: GiftType;
  card: Card;
  to: string;
  message: string;
  promise: string;
  photo: Uint8Array<ArrayBuffer> | null;
  voice: Uint8Array<ArrayBuffer> | null;
  name: string;
  anonymous: boolean;
};
type Stored = Omit<Draft, "photo" | "voice"> & { at: number; photo: string | null; voice: string | null };

const WEEK = 7 * 24 * 60 * 60_000;
const BLANK: Draft = { id: "", step: 0, type: "present", card: firstCard(), to: "", message: "", promise: "", photo: null, voice: null, name: "", anonymous: false };
const EMPTY = { draft: BLANK, restored: false };
const words = (x: unknown) => (typeof x === "string" ? x : "");

function restore(key: string): { draft: Draft; restored: boolean } {
  // The name is the same for every friend this phone writes to.
  const fresh = { ...BLANK, id: newId(), name: words(recall("name")) };
  const s = recall<Stored>(`draft_${key}`);
  if (!s?.id || !s.card || !(Date.now() - s.at < WEEK)) return { draft: fresh, restored: false };
  try {
    const draft = {
      id: words(s.id),
      step: Math.min(2, Math.max(0, Math.round(Number(s.step) || 0))),
      type: Object.hasOwn(GIFTS, s.type) ? s.type : fresh.type,
      card: readCard({ ...fresh.card, ...s.card }),
      to: words(s.to),
      message: words(s.message),
      promise: words(s.promise),
      photo: toBytes(s.photo),
      voice: toBytes(s.voice),
      name: words(s.name) || fresh.name,
      anonymous: s.anonymous === true,
    };
    return { draft, restored: draft.step > 0 };
  } catch {
    return { draft: fresh, restored: false };
  }
}

const drafts = new Map<string, { draft: Draft; restored: boolean }>();
const listeners = new Set<() => void>();
const waiting = new Map<string, ReturnType<typeof setTimeout>>();

const get = (key: string) => {
  const known = drafts.get(key);
  if (known) return known;
  const found = restore(key);
  drafts.set(key, found);
  return found;
};
function store(key: string) {
  clearTimeout(waiting.get(key));
  waiting.delete(key);
  const { draft } = get(key);
  const text = { ...draft, at: Date.now() };
  // When space on the phone runs out, the words matter more than the photo and the voice.
  if (!remember(`draft_${key}`, { ...text, photo: toText(draft.photo), voice: toText(draft.voice) })) remember(`draft_${key}`, { ...text, photo: null, voice: null });
}
const set = (key: string, value: { draft: Draft; restored: boolean }) => {
  drafts.set(key, value);
  listeners.forEach((l) => l());
};
function subscribe(listener: () => void) {
  const leaving = () => [...waiting.keys()].forEach(store);
  listeners.add(listener);
  addEventListener("pagehide", leaving);
  document.addEventListener("visibilitychange", leaving);
  return () => {
    leaving();
    listeners.delete(listener);
    removeEventListener("pagehide", leaving);
    document.removeEventListener("visibilitychange", leaving);
  };
}

/** `key` is the slug of the box, or "card" for a card of its own. */
export function useDraft(key: string) {
  const { draft, restored } = useSyncExternalStore(subscribe, () => get(key), () => EMPTY);
  const change = useCallback(
    (change: Partial<Draft>) => {
      const now = get(key);
      set(key, { ...now, draft: { ...now.draft, ...change } });
      clearTimeout(waiting.get(key));
      waiting.set(key, setTimeout(() => store(key), 500));
    },
    [key],
  );
  /** After sending, or to start again. The name stays for the next one. */
  const clear = useCallback(() => {
    clearTimeout(waiting.get(key));
    waiting.delete(key);
    const { name } = get(key).draft;
    if (name) remember("name", name);
    remember(`draft_${key}`, null);
    set(key, { draft: { ...BLANK, id: newId(), name }, restored: false });
  }, [key]);
  return { draft, restored, change, clear };
}

/* The steps in the phone's history, so that its back button goes one step back and not off the page. */
type Step = { wishboxStep?: number; wishboxDepth?: number; wishboxPreview?: boolean } | null;
const here = () => history.state as Step;
/** How many entries were added on this page. A kept draft may begin in the middle, without any. */
export const depth = () => here()?.wishboxDepth ?? 0;
export function enter(from: number, to: number, preview = false) {
  const wishboxDepth = depth();
  history.replaceState({ ...here(), wishboxStep: from, wishboxDepth, wishboxPreview: false }, "");
  history.pushState({ ...here(), wishboxStep: to, wishboxDepth: wishboxDepth + 1, wishboxPreview: preview }, "");
}
export const inPreview = () => here()?.wishboxPreview === true;
