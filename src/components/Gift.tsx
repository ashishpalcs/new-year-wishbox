import type { GiftType } from "@/lib/options";

const rays = (n: number) => Array.from({ length: n }, (_, i) => (360 / n) * i);

const ART: Record<GiftType, React.ReactNode> = {
  present: (
    <>
      <path d="M12 38h56v31q0 4-4 4H16q-4 0-4-4Z" fill="url(#a-red)" />
      <path d="M52 38h16v31q0 4-4 4H52Z" fill="#5a0c0c" opacity=".35" />
      <path d="M34 38h12v35H34z" fill="url(#a-gold)" />
      <rect x="8" y="27" width="64" height="13" rx="3" fill="url(#a-red)" />
      <path d="M9 40h62v3H12Z" fill="#3a0707" opacity=".4" />
      <path d="M34 27h12v13H34z" fill="url(#a-gold)" />
      <path d="M40 27C20 28 14 9 25 8s14 11 15 19Zm0 0c20 1 26-18 15-19S41 19 40 27Z" fill="url(#a-gold)" />
      <path d="M38 25C27 24 21 15 26 13s10 6 12 12Zm4 0c11-1 17-10 12-12s-10 6-12 12Z" fill="#8a4d08" opacity=".55" />
      <ellipse cx="40" cy="26" rx="5" ry="4" fill="url(#a-bloom)" />
      <path d="M12 30h18" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".5" />
    </>
  ),
  lantern: (
    <>
      <circle className="art-glow" cx="40" cy="40" r="39" fill="url(#a-glow)" />
      <path d="M40 2v10M40 64v12M34 65v8M46 65v8" stroke="url(#a-gold)" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M24 17h32q14 11 14 22T56 62H24Q10 50 10 39T24 17Z" fill="url(#a-red)" />
      <path d="M33 17h14q8 11 8 22t-8 23H33q-8-12-8-23t8-22Z" fill="#ffb03a" opacity=".85" />
      <ellipse cx="40" cy="42" rx="8" ry="15" fill="#fff4c9" opacity=".9" />
      <path d="M33 17q-8 11-8 22t8 23M47 17q8 11 8 22t-8 23M40 17v45" stroke="#8f1f14" strokeWidth="1.3" fill="none" />
      <rect x="24" y="12" width="32" height="6" rx="2" fill="url(#a-gold)" />
      <rect x="26" y="60" width="28" height="6" rx="2" fill="url(#a-gold)" />
    </>
  ),
  sparkler: (
    <>
      <path d="M18 77 45 35" stroke="url(#a-wood)" strokeWidth="3.5" strokeLinecap="round" />
      <circle className="art-glow" cx="47" cy="31" r="31" fill="url(#a-glow)" />
      <g className="art-spin" stroke="#ffe39a" strokeLinecap="round">
        {rays(16).map((a, i) => (
          <path key={a} d={i % 2 ? "M47 24v-13" : "M47 22V4"} strokeWidth={i % 2 ? 1.3 : 2} transform={`rotate(${a} 47 31)`} />
        ))}
      </g>
      <circle cx="47" cy="31" r="5" fill="#fffdf0" />
    </>
  ),
  star: (
    <>
      <circle className="art-glow" cx="40" cy="41" r="39" fill="url(#a-glow)" />
      <path d="m40 6 10 21 23 3-17 16 4 23-20-11-20 11 4-23L7 30l23-3Z" fill="url(#a-gold)" stroke="#f6c453" strokeWidth="3" strokeLinejoin="round" />
      <path d="M40 41V6l10 21ZM40 41l33-11-17 16ZM40 41l20 28-20-11ZM40 41 20 69l4-23ZM40 41 7 30l23-3Z" fill="#8a4d08" opacity=".3" />
      <path d="M40 41V6L30 27ZM40 41 7 30l17 16Z" fill="#fff" opacity=".35" />
    </>
  ),
  sweets: (
    <>
      {[[27, 45], [53, 45], [40, 47], [33, 29], [47, 29], [40, 16]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="11.5" fill="url(#a-ball)" />
          <path d={`M${x - 3} ${y - 4}l3 2M${x + 2} ${y + 1}l3-2`} stroke="#4c7a2c" strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
      <path d="M8 51h64q-4 21-22 21H30Q12 72 8 51Z" fill="url(#a-gold)" />
      <ellipse cx="40" cy="51" rx="32" ry="3.5" fill="#7d450a" opacity=".55" />
      <path d="M16 57q5 11 16 12" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".6" />
    </>
  ),
  clock: (
    <>
      <path d="m23 66-5 9M57 66l5 9" stroke="url(#a-wood)" strokeWidth="5" strokeLinecap="round" />
      <path d="M8 21a10 10 0 0 1 17-10ZM72 21a10 10 0 0 0-17-10Z" fill="url(#a-gold)" />
      <circle cx="40" cy="42" r="30" fill="url(#a-gold)" />
      <circle cx="40" cy="42" r="24" fill="#8a4d08" />
      <circle cx="40" cy="42" r="23" fill="url(#a-pearl)" />
      {rays(12).map((a) => (
        <path key={a} d="M40 22v3" stroke="#5a1606" strokeWidth="1.8" transform={`rotate(${a} 40 42)`} />
      ))}
      <path d="M40 42v-11" stroke="#4a1019" strokeWidth="3.5" strokeLinecap="round" transform="rotate(-6 40 42)" />
      <path className="art-tick" d="M40 42V25" stroke="#c22d20" strokeWidth="2" strokeLinecap="round" />
      <circle cx="40" cy="42" r="2.5" fill="#4a1019" />
      <path d="M22 34q5-11 16-13" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".8" />
    </>
  ),
  bouquet: (
    <>
      <path d="M10 34q10-3 18 6M70 34q-10-3-18 6M20 14q8 4 12 14M60 14q-8 4-12 14" stroke="url(#a-green)" strokeWidth="5" strokeLinecap="round" fill="none" />
      {([[23, 27, "petal"], [57, 27, "bloom"], [40, 17, "blush"], [40, 35, "petal"]] as const).map(([x, y, c]) => (
        <g key={`${x}-${y}`}>
          {rays(7).map((a) => (
            <ellipse key={a} cx={x} cy={y - 7} rx="4.6" ry="6.5" fill={`url(#a-${c})`} transform={`rotate(${a} ${x} ${y})`} />
          ))}
          <circle cx={x} cy={y} r="4" fill="url(#a-ball)" />
        </g>
      ))}
      <path d="M15 41q25 14 50 0L47 77H33Z" fill="url(#a-cream)" />
      <path d="M40 48 33 77h14Z" fill="#a87a3c" opacity=".25" />
      <path d="M29 60h22l-2 6H31Z" fill="url(#a-red)" />
    </>
  ),
  envelope: (
    <>
      <rect x="6" y="19" width="68" height="47" rx="4" fill="url(#a-cream)" />
      <path d="m8 64 26-22M72 64 46 42" stroke="#b98d50" strokeWidth="1.6" />
      <path d="M7 21q0-2 3-2h60q3 0 3 2L43 46q-3 2-6 0Z" fill="#fff6e3" stroke="#c89c5c" strokeWidth="1.4" />
      <circle cx="40" cy="46" r="10" fill="url(#a-petal)" />
      <path d="M40 52c-9-6-6-12-2-11q2 1 2 3 0-2 2-3c4-1 7 5-2 11Z" fill="#7c120f" opacity=".7" />
    </>
  ),
};

export function Gift({ type, className = "" }: { type: GiftType; className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={`gift ${className}`} aria-hidden="true">
      {ART[type]}
    </svg>
  );
}
