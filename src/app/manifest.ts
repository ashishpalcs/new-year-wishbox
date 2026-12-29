import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Wish Box",
    short_name: "Wish Box",
    description: "New Year wishes, sealed till midnight.",
    lang: "en",
    start_url: "/",
    // Not "standalone": on an iPhone that would be a second place without the owner's sign-in.
    display: "browser",
    background_color: "#1d0709",
    theme_color: "#1d0709",
    icons: [
      { src: "/icons/192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
