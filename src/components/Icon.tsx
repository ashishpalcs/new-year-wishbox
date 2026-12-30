/** Small line icons on a 24 by 24 grid, in the colour of the text around them. */
const LINES = {
  close: "M6 6l12 12M18 6 6 18",
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  down: "M5 9l7 7 7-7",
  check: "M5 12.500l4.500 4.500L19 7.500",
  plus: "M12 5v14M5 12h14",
  share: "M12 15V4M8 7.500 12 4l4 3.500M6 11v8.500h12V11",
  save: "M12 4v11M8 11.500l4 3.500 4-3.500M5 19.500h14",
  copy: "M9 9h10v11H9ZM15 9V4H5v11h4",
  link: "M10 14a4 4 0 0 0 6 .4l2.600-2.600a4 4 0 0 0-5.600-5.700l-1.400 1.400M14 10a4 4 0 0 0-6-.4l-2.600 2.600a4 4 0 0 0 5.600 5.700l1.400-1.400",
  status: "M12.500 3.500a8.500 8.500 0 0 1 7.500 5.600M20.400 13a8.500 8.500 0 0 1-5 6.800M11 20.500a8.500 8.500 0 0 1-7.400-7.200M4 9a8.500 8.500 0 0 1 4.600-4.800M12 8.500v7M8.500 12h7",
  shuffle: "M4 7h3.500l9 10H20M4 17h3.500l2.400-2.700M14 9.300 16.500 7H20M18 5l2 2-2 2M18 15l2 2-2 2",
  pen: "M5 19l1-4L16.500 4.500l3 3L9 18Z",
  trash: "M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13",
  undo: "M8 5 4 9l4 4M4 9h9.500a5.500 5.500 0 0 1 0 11H9",
  lock: "M6 11h12v9H6ZM8.500 11V8a3.500 3.500 0 0 1 7 0v3",
  bell: "M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15ZM10 21h4",
  mic: "M12 3.500a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0v-5a3 3 0 0 0-3-3ZM6 11.500a6 6 0 0 0 12 0M12 17.500V21",
  camera: "M4 8.500h3.200L8.800 6h6.400l1.600 2.500H20V19H4ZM12 16.800a3.300 3.300 0 1 0 0-6.600 3.300 3.300 0 0 0 0 6.600Z",
  ticket: "M4 7.500h16V11a1.500 1.500 0 0 0 0 3v3.500H4V14a1.500 1.500 0 0 0 0-3ZM14 8v2M14 12v1.500M14 15.500v2",
  settings: "M5 8h7M16 8h3M5 16h3M12 16h7M14 6v4M10 14v4",
  eye: "M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6ZM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z",
  qr: "M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h2v2M20 14v2M14 20v-2M17.500 17.500H20V20",
  heart: "M12 20C2 12.500 5 5 9.200 5c1.600 0 2.500 1 2.800 2 .3-1 1.200-2 2.800-2C19 5 22 12.500 12 20Z",
  instagram: "M7 3.5h10A3.5 3.5 0 0 1 20.5 7v10a3.5 3.5 0 0 1-3.5 3.5H7A3.5 3.5 0 0 1 3.5 17V7A3.5 3.5 0 0 1 7 3.5ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM17.2 6.8h.01",
};
const SOLID = {
  play: "M8 5.500v13l10.500-6.500Z",
  pause: "M7 5.500h3.500v13H7ZM13.500 5.500H17v13h-3.500Z",
  stop: "M7 7h10v10H7Z",
  more: "M5 10.300a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400ZM12 10.300a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400ZM19 10.300a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400Z",
  music: "M9 5 20 3v13a3.200 3.200 0 1 1-2-3V7.500l-7 1.300V18a3.200 3.200 0 1 1-2-3Z",
  whatsapp: "M12 3a9 9 0 0 0-7.700 13.600L3 21l4.600-1.200A9 9 0 1 0 12 3Zm0 1.700a7.300 7.300 0 1 1-3.800 13.600l-.4-.2-2.400.6.700-2.300-.300-.400A7.300 7.300 0 0 1 12 4.700ZM9 7.800c-.300 0-.700.100-1 .500-1.300 1.500-.700 3.600 1.300 5.700s4.300 2.700 5.900 1.500c.500-.400.700-.900.600-1.400l-2-1-1 1.100c-1.300-.500-2.300-1.500-2.900-2.800l1-1-.8-2.200c-.200-.300-.600-.400-1.100-.400Z",
};
export type IconName = keyof typeof LINES | keyof typeof SOLID;

export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`icon ${className}`} aria-hidden="true">
      {name in SOLID ? (
        <path d={SOLID[name as keyof typeof SOLID]} fill="currentColor" fillRule="evenodd" />
      ) : (
        <path d={LINES[name as keyof typeof LINES]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}
