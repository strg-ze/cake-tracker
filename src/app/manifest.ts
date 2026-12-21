// The web app manifest. This is what lets your mom "Add to Home screen"
// and open the app full-screen like a normal phone app (that's the "PWA" part).
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Andrea's Cakes",
    short_name: "Cakes",
    description: "Orders, baking and deliveries for Andrea's Cakes",
    start_url: "/",
    display: "standalone",
    background_color: "#fdf2f8",
    theme_color: "#db2777",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
