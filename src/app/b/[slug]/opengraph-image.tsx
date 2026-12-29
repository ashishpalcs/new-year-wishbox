import { ImageResponse } from "next/og";
import { THEMES } from "@/lib/options";
import { boxBySlug } from "@/lib/store";

export const alt = "A New Year wish box";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const box = await boxBySlug((await params).slug);
  const c = THEMES[box?.theme ?? "coral"];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", padding: 70, gap: 50, background: "linear-gradient(#0c1338, #2c3478)", color: "#fff6e3" }}>
        <svg width="400" height="330" viewBox="0 0 280 230">
          <path d="M58 92h164v24H58z" fill="#ffe7ac" />
          <g transform="rotate(-6 140 76)">
            <path d="M140 58C100 60 92 22 114 20c18-1 26 20 26 38Zm0 0c40 2 48-36 26-38-18-1-26 20-26 38Z" fill={c.ribbon} />
            <rect x="42" y="58" width="196" height="36" rx="9" fill={c.box} />
            <path d="M126 58h28v36h-28z" fill={c.ribbon} />
          </g>
          <path d="M54 108h172l-6 96q-1 12-13 12H73q-12 0-13-12Z" fill={c.box} />
          <path d="M126 108h28v108h-28z" fill={c.ribbon} />
        </svg>
        <div style={{ display: "flex", flexDirection: "column", width: 610 }}>
          <div style={{ fontSize: 68, lineHeight: 1.1, wordBreak: "break-word" }}>{box ? `${box.ownerName}'s New Year wish box` : "New Year wish box"}</div>
          <div style={{ fontSize: 36, marginTop: 26, color: "#ffc857" }}>Leave a gift with a message inside</div>
        </div>
      </div>
    ),
    size,
  );
}
