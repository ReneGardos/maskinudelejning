import type { MetadataRoute } from "next"
import { SITE_NAME } from "@/lib/site"

/** Gør siden til en web-app, der kan lægges på telefonens startskærm. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: "Succes",
    description: "Lej maskiner i Herning og Midtjylland. Se ledighed og pris med det samme.",
    lang: "da",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ff7a1a",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Book en maskine", url: "/booking" },
      { name: "Mine bookinger", url: "/min-konto" },
    ],
  }
}
