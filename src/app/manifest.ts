import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cofrinho a dois",
    short_name: "Cofrinho",
    lang: "pt-BR",
    start_url: "/",
    display: "standalone",
    background_color: "#ece8e1",
    theme_color: "#ece8e1",
    icons: [
      { src: "/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
