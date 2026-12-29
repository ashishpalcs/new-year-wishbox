import type { GiftType } from "@/lib/options";

const ART: Record<GiftType, React.ReactNode> = {
  present: (
    <>
      <rect x="12" y="36" width="56" height="36" rx="4" fill="#ff8a70" />
      <rect x="8" y="26" width="64" height="14" rx="4" fill="#ffa892" />
      <path d="M35 26h10v46H35z" fill="#fff6e3" />
      <path d="M40 26C22 26 20 10 29 10s11 10 11 16Zm0 0c18 0 20-16 11-16S40 20 40 26Z" fill="#fff6e3" stroke="#e8604c" strokeWidth="2" />
    </>
  ),
  lantern: (
    <>
      <path d="M40 4v9M40 63v12M34 65v7M46 65v7" stroke="#ffc857" strokeWidth="3" strokeLinecap="round" />
      <path d="M22 18h36l8 20-12 24H26L14 38Z" fill="#e8604c" />
      <path d="M33 18h14l3 20-4 24H34l-4-24Z" fill="#ffd27a" />
      <path d="M22 18h36M26 62h28M14 38h52" stroke="#ffc857" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  sparkler: (
    <>
      <path d="M22 75 42 38" stroke="#c3c9ec" strokeWidth="4" strokeLinecap="round" />
      <path d="M46 6v12M46 44v12M22 31h12M58 31h14M29 14l8 8M55 40l9 9M63 14l-8 8M29 48l8-8" stroke="#ffc857" strokeWidth="4" strokeLinecap="round" />
      <circle cx="46" cy="31" r="7" fill="#fff6e3" />
    </>
  ),
  star: (
    <>
      <path d="m40 6 10 21 23 3-17 16 4 23-20-11-20 11 4-23L7 30l23-3Z" fill="#ffc857" stroke="#ffc857" strokeWidth="4" strokeLinejoin="round" />
      <path d="M32 40v2M48 40v2M33 49q7 6 14 0" stroke="#7a4b00" strokeWidth="3.5" strokeLinecap="round" fill="none" />
    </>
  ),
  sweets: (
    <>
      <circle cx="28" cy="46" r="14" fill="#ffa53d" />
      <circle cx="52" cy="46" r="14" fill="#ffb95e" />
      <circle cx="40" cy="28" r="14" fill="#ffc97f" />
      <path d="M36 24l3 3M44 30l3-2M24 42l3 3M54 40l3 3M46 47l3 2" stroke="#4c8f4a" strokeWidth="3" strokeLinecap="round" />
      <path d="M8 52h64q-4 20-20 20H28Q12 72 8 52Z" fill="#1f9c93" />
      <path d="M8 52h64" stroke="#ffd27a" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  clock: (
    <>
      <path d="m22 66-6 8M58 66l6 8" stroke="#8a5fd0" strokeWidth="6" strokeLinecap="round" />
      <circle cx="18" cy="16" r="9" fill="#ffc857" />
      <circle cx="62" cy="16" r="9" fill="#ffc857" />
      <circle cx="40" cy="42" r="30" fill="#8a5fd0" />
      <circle cx="40" cy="42" r="22" fill="#fff6e3" />
      <path d="M40 42V25M40 42l-5-13" stroke="#0c1338" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  bouquet: (
    <>
      <path d="M40 72 24 36M40 72V34M40 72l16-36" stroke="#4fae7b" strokeWidth="4" />
      <circle cx="22" cy="28" r="12" fill="#ff8a70" />
      <circle cx="58" cy="28" r="12" fill="#ffc857" />
      <circle cx="40" cy="19" r="13" fill="#c9a6ff" />
      <circle cx="22" cy="28" r="4" fill="#fff6e3" />
      <circle cx="58" cy="28" r="4" fill="#fff6e3" />
      <circle cx="40" cy="19" r="4" fill="#fff6e3" />
      <path d="M18 42q22 12 44 0L46 75H34Z" fill="#fff6e3" />
      <path d="M31 60h18" stroke="#e8604c" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  envelope: (
    <>
      <rect x="7" y="18" width="66" height="48" rx="5" fill="#fff6e3" />
      <path d="m9 63 24-22M71 63 47 41" stroke="#e3cfa4" strokeWidth="3" />
      <path d="M8 21 40 48l32-27" fill="none" stroke="#e3cfa4" strokeWidth="4" strokeLinejoin="round" />
      <path d="M40 56c-16-10-10-20-4-18q3 1 4 4 1-3 4-4c6-2 12 8-4 18Z" fill="#e8604c" />
    </>
  ),
};

export function Gift({ type, className }: { type: GiftType; className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      {ART[type]}
    </svg>
  );
}
