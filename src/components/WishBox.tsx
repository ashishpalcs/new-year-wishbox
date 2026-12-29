import { THEMES, type Theme } from "@/lib/options";

const SPARKS = Array.from({ length: 16 }, (_, i) => ({
  left: `${24 + ((i * 37) % 52)}%`,
  animationDelay: `${((i * 7) % 16) / 5}s`,
  animationDuration: `${2.4 + (i % 5) * 0.4}s`,
  "--drift": `${((i * 29) % 30) - 15}cqw`,
}));

/** A gift box built from CSS 3D planes, sized by its own width. */
export function WishBox({ theme, open = false, className = "" }: { theme: Theme; open?: boolean; className?: string }) {
  const c = THEMES[theme];
  return (
    <div
      className={`wb ${className}`}
      data-open={open}
      aria-hidden="true"
      style={{ "--box": c.box, "--dark": c.dark, "--ribbon": c.ribbon } as React.CSSProperties}
    >
      <div className="wb-halo" />
      <div className="wb-shadow" />
      <div className="wb-stage">
        <div className="wb-tilt">
          <div className="wb-face wb-back" />
          <div className="wb-face wb-left" />
          <div className="wb-inside" />
          <div className="wb-face wb-right" />
          <div className="wb-face wb-front" />
          <div className="wb-beam" />
          <div className="wb-lid">
            <div className="wb-under" />
            <div className="wb-lip wb-lip-back" />
            <div className="wb-lip wb-lip-left" />
            <div className="wb-lip wb-lip-right" />
            <div className="wb-lip wb-lip-front" />
            <div className="wb-top" />
            <svg className="wb-bow" viewBox="0 0 120 80">
              <path d="M58 66 30 80l-2-9-9-1 34-14ZM62 66l28 14 2-9 9-1-34-14Z" fill="url(#a-gold)" />
              <path d="M58 60C20 66-4 40 8 20S50 20 60 56Z" fill="url(#a-gold)" />
              <path d="M62 60c38 6 62-20 50-40S70 20 60 56Z" fill="url(#a-gold)" />
              <path d="M55 55C32 56 12 42 18 29s26 0 37 26ZM65 55c23 1 43-13 37-26s-26 0-37 26Z" fill="#7a430a" opacity=".7" />
              <path d="M57 56C36 34 34 8 48 6s14 26 12 50ZM63 56C84 34 86 8 72 6S58 32 60 56Z" fill="url(#a-gold)" />
              <path d="M56 48C46 32 44 16 50 14s8 18 6 34ZM64 48c10-16 12-32 6-34s-8 18-6 34Z" fill="#7a430a" opacity=".55" />
              <path d="M10 24q8-10 22-3M110 24q-8-10-22-3" stroke="#fffbe6" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity=".8" />
              <rect x="50" y="46" width="20" height="19" rx="7" fill="url(#a-gold)" />
              <path d="M56 49v13M62 48v15" stroke="#8a4d08" strokeWidth="1.2" opacity=".5" />
            </svg>
          </div>
        </div>
      </div>
      <div className="wb-sparks">
        {SPARKS.map((s, i) => (
          <i key={i} style={s as React.CSSProperties} />
        ))}
      </div>
    </div>
  );
}
