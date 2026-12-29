"use client";

import { Component, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { countTo } from "@/lib/clock";
import { music } from "@/lib/music";
import type { Look } from "@/lib/options";
import { FIGURE_STEP, FIGURES, sky } from "@/lib/sky";
import { Fireworks } from "./Fireworks";
import { Icon } from "./Icon";
import { MusicButton } from "./MusicPlayer";
import { Scene } from "./Scene";

/** Sound and pictures are extras. Whatever goes wrong with them, the clock and the page carry on. */
const attempt = (extra: () => void) => {
  try {
    extra();
  } catch {}
};
class Safe extends Component<{ onFail?: () => void; children: React.ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch() {
    this.props.onFail?.();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** The sound of each second. */
function ring(left: number) {
  if (left > 30) return;
  if (left > 10) attempt(() => music.beat());
  else if (left) attempt(() => music.toll(left));
  else {
    attempt(() => music.rise());
    attempt(() => music.boom());
  }
}

/** Keeps the screen from going dark. Phones may refuse, and they let go whenever the page is hidden. */
function useAwake(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let lock: WakeLockSentinel | undefined;
    let over = false;
    const ask = async () => {
      if (document.hidden) return;
      try {
        const got = await navigator.wakeLock.request("screen");
        if (over) await got.release();
        else lock = got;
      } catch {}
    };
    void ask();
    document.addEventListener("visibilitychange", ask);
    return () => {
      over = true;
      document.removeEventListener("visibilitychange", ask);
      lock?.release().catch(() => {});
    };
  }, [on]);
}

/** The year in strings of light. The sparks of `sky.show` land exactly on it. */
function Year({ year, ref }: { year: number; ref: React.Ref<SVGSVGElement> }) {
  const digits = [...String(year)];
  const lines = digits.map((n, i) => <path key={i} d={FIGURES[Number(n)]} transform={`translate(${i * FIGURE_STEP})`} />);
  return (
    <svg ref={ref} className="show-year" viewBox={`0 0 ${digits.length * FIGURE_STEP - 10} 90`} aria-hidden="true">
      <g stroke="#ff8a2a" strokeWidth="20" opacity=".16">{lines}</g>
      <g stroke="#ff9d2e" strokeWidth="12" opacity=".3">{lines}</g>
      <g stroke="#f6a52c" strokeWidth="6.5">{lines}</g>
      <g stroke="#fff6d6" strokeWidth="3.4" strokeDasharray="0 7">{lines}</g>
    </svg>
  );
}

/** The dark layer: the last ten seconds, and with `left` at 0 the New Year. */
function Show({ left, year, look, name, lights, onClose, children }: { left: number; year: number; look: Look; name?: string; lights: number; /** `chosen` is false when the page itself was left. */ onClose: (chosen: boolean) => void; children?: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const figures = useRef<SVGSVGElement>(null);
  const leaving = useRef(false);
  const over = left === 0;

  useLayoutEffect(() => {
    const el = dialog.current;
    leaving.current = false;
    el?.showModal();
    el?.focus({ preventScroll: true });
    return () => {
      leaving.current = true;
      el?.close();
    };
  }, []);

  useEffect(() => {
    if (!over) return;
    const timers = [
      setTimeout(() => attempt(() => sky.show(year, figures.current?.getBoundingClientRect())), 350),
      // More lanterns follow out of the open box.
      ...Array.from({ length: 10 }, (_, i) => setTimeout(() => attempt(sky.lantern), 700 + i * 480)),
    ];
    return () => timers.forEach(clearTimeout);
  }, [over, year]);

  const close = () => dialog.current?.close();
  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      className="show"
      aria-label={`The New Year ${year}`}
      data-over={over || undefined}
      data-beat={left % 2}
      style={{ "--leak": over ? undefined : (11 - left) / 11, "--shake": 11 - left } as React.CSSProperties}
      onClose={(e) => !e.currentTarget.open && onClose(!leaving.current)}
    >
      <Safe>
        <Scene look={look} name={name} open={over} lights={lights}>
          {over && (
            <div
              className="show-words"
              // The main button takes the person on, so the show makes way for it.
              onClick={(e) => e.target instanceof Element && e.target.closest("a, button") && close()}
            >
              <Safe>{children}</Safe>
              <button type="button" className="link mx-auto mt-3 block min-h-11 px-4 text-mist">
                Close
              </button>
            </div>
          )}
        </Scene>
      </Safe>
      <div className="show-figure">
        {over ? (
          <Safe>
            <Year year={year} ref={figures} />
          </Safe>
        ) : (
          <span key={left} className="show-number">
            {left}
          </span>
        )}
      </div>
      {over && <div className="show-flash" />}
      <p role="status" className="sr-only">
        {over ? `Happy New Year ${year}!` : "The New Year is only seconds away."}
      </p>
      <div className="fixed right-2 top-2 flex">
        <Safe>
          <MusicButton />
        </Safe>
        <button type="button" className="icon-btn" aria-label="Close" onClick={close}>
          <Icon name="close" className="size-6" />
        </button>
      </div>
    </dialog>
  );
}

/** The show once more, from five, whatever the time is. */
function Replay({ children, ...show }: Omit<Parameters<typeof Show>[0], "left">) {
  const [left, setLeft] = useState(5);
  useEffect(() => {
    let n = 5;
    attempt(() => music.duck(true));
    ring(n);
    const timer = setInterval(() => {
      setLeft(--n);
      if (!n) {
        clearInterval(timer);
        attempt(() => music.duck(false));
      }
      ring(n);
    }, 1000);
    return () => {
      clearInterval(timer);
      attempt(() => music.duck(false));
    };
  }, []);
  return (
    <Show {...show} left={left}>
      {children}
    </Show>
  );
}

/** Floats over the page and over any open window, and lets every tap through. */
function Floating({ className, children }: { className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    attempt(() => {
      if (!el?.showPopover) return;
      el.popover = "manual";
      el.showPopover();
    });
    return () => attempt(() => el?.hidePopover?.());
  }, []);
  return (
    <div ref={ref} className={`floating ${className}`}>
      {children}
    </div>
  );
}

/** Midnight for someone who is busy: fireworks behind the page, and a short greeting. */
function Quiet({ year, onDone }: { year: number; onDone: () => void }) {
  const done = useEffectEvent(onDone);
  useEffect(() => {
    const timers = [setTimeout(() => attempt(() => sky.show(year)), 300), setTimeout(() => done(), 14_000)];
    return () => timers.forEach(clearTimeout);
  }, [year]);
  return (
    <>
      <Safe>
        <div className="show-behind">
          <Fireworks full />
        </div>
      </Safe>
      <Floating className="floating-pill">
        <p role="status">Happy New Year!</p>
      </Floating>
    </>
  );
}

/**
 * The last minute of the year and the show at midnight, over whatever page it stands on. Until then it shows nothing.
 *
 * `onZero` is called exactly once, when the New Year begins or when a sleeping phone wakes up after it, but not when the page was only opened later.
 * `children` appear under the year. A tap on any link or button in them also closes the show.
 * `onClose` is called when the show is closed after zero. Closing it earlier leaves a small number and quiet fireworks.
 */
export function Midnight({ to, year, look, name, lights = 0, quiet = false, replay = 0, onZero, onClose, children }: { to: number; year: number; look: Look; name?: string; lights?: number; quiet?: boolean; replay?: number; onZero?: () => void; onClose?: () => void; children?: React.ReactNode }) {
  // Seconds left, only during the last minute.
  const [left, setLeft] = useState<number | null>(null);
  const [end, setEnd] = useState<"show" | "quiet" | null>(null);
  const [near, setNear] = useState(false);
  // Closed before zero.
  const [away, setAway] = useState(false);
  const [replayed, setReplayed] = useState(0);
  // The midnights that this page has waited for, and that have been.
  const waited = useRef(0);
  const rang = useRef(0);
  const calm = quiet || away;

  const tick = useEffectEvent((now: number) => {
    if (now) {
      waited.current = to;
      if (now <= 600) setNear(true);
      setLeft(now > 60 ? null : now);
      if (!calm) ring(now);
      return;
    }
    if (waited.current !== to || rang.current === to) return;
    rang.current = to;
    setLeft(null);
    setEnd(calm ? "quiet" : "show");
    if (!calm) ring(0);
    onZero?.();
  });
  useEffect(() => countTo(to, (now) => tick(now)), [to]);

  // Something else has begun, for example the first gift is being opened.
  if (quiet && end === "show") setEnd(null);

  const hush = left !== null && !calm;
  useEffect(() => {
    if (!hush) return;
    attempt(() => music.duck(true));
    return () => attempt(() => music.duck(false));
  }, [hush]);
  useAwake(near && !quiet);

  const finish = () => {
    setEnd(null);
    setNear(false);
  };
  const dark = end === "show" || (hush && left <= 10);
  const scene = { year, look, name, lights };
  return (
    <>
      {left !== null && !dark && (
        <Safe>
          {calm ? (
            <Floating key="pill" className="floating-pill">
              <p>
                New Year in <b className="floating-figures">{left}</b>
              </p>
            </Floating>
          ) : (
            <Floating key="lantern" className="floating-lantern">
              <p className="font-display">{left}</p>
              <p role="status" className="sr-only">One minute to the New Year.</p>
            </Floating>
          )}
        </Safe>
      )}
      {dark && (
        <Safe
          onFail={() => {
            setAway(true);
            if (end) setEnd("quiet");
          }}
        >
          <Show
            {...scene}
            left={left ?? 0}
            onClose={(chosen) => {
              if (end) {
                finish();
                onClose?.();
              } else if (chosen) setAway(true);
            }}
          >
            {children}
          </Show>
        </Safe>
      )}
      {end === "quiet" && (
        <Safe onFail={finish}>
          <Quiet year={year} onDone={finish} />
        </Safe>
      )}
      {replay > replayed && !dark && left === null && (
        <Safe key={replay} onFail={() => setReplayed(replay)}>
          <Replay
            {...scene}
            onClose={() => {
              setReplayed(replay);
              onClose?.();
            }}
          >
            {children}
          </Replay>
        </Safe>
      )}
    </>
  );
}
