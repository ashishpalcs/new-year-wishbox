/** Shared shading for all illustrations. Rendered once, in the layout. */
const LINEAR: Record<string, string[]> = {
  gold: ["#fff0b8", "#f3b93f", "#a86510"],
  red: ["#ff7a5c", "#d43326", "#7c120f"],
  rose: ["#ffc6c4", "#e8718a", "#973052"],
  cream: ["#ffffff", "#fbe8c6", "#cfa76a"],
  green: ["#8fc66b", "#3f8a43", "#17491f"],
  wood: ["#c98245", "#8a4a20", "#4a210c"],
};
const BALL: Record<string, string[]> = {
  ball: ["#fff3bd", "#f7a62b", "#a84d08"],
  pearl: ["#ffffff", "#ffe9c0", "#d59b4f"],
  petal: ["#ffd9c9", "#ee6a57", "#8f1e22"],
  bloom: ["#fff2ad", "#f6b32c", "#b85e08"],
  blush: ["#fff0ee", "#f29aa6", "#a8405f"],
};
const stops = (c: string[]) => c.map((color, i) => <stop key={i} offset={i / 2} stopColor={color} />);

export function ArtDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        {Object.entries(LINEAR).map(([k, c]) => (
          <linearGradient key={k} id={`a-${k}`} x1="0" y1="0" x2="1" y2="1">
            {stops(c)}
          </linearGradient>
        ))}
        {Object.entries(BALL).map(([k, c]) => (
          <radialGradient key={k} id={`a-${k}`} cx=".35" cy=".3" r=".8">
            {stops(c)}
          </radialGradient>
        ))}
        <radialGradient id="a-glow">
          <stop offset="0" stopColor="#fff3c4" stopOpacity=".95" />
          <stop offset=".4" stopColor="#ffc04a" stopOpacity=".45" />
          <stop offset="1" stopColor="#ff8a2a" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}
