import type { MetadataRoute } from "next";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/constants";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — ${SITE_TAGLINE}`,
    short_name: SITE_NAME,
    description:
      "Nền tảng học tiếng Anh chuẩn CEFR từ A1 đến B2 với Flashcard, SRS, 44 âm IPA, Ngữ pháp, Chatbot Gấu Pathy và Đấu trường 3D.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF6EE",
    theme_color: "#F59E0B",
    orientation: "portrait",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
