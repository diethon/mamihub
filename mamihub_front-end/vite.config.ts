import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";
// https://vite.dev/config/
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const site =
    env.VITE_SITE_URL?.trim() ||
    (command === "build" ? "https://app.mamihub.shop" : "");
  if (site) {
    const url = new URL(site);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      (command === "build" &&
        (url.protocol !== "https:" ||
          ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)))
    ) {
      throw new Error(
        "VITE_SITE_URL must be a public origin without credentials, path, query or fragment (HTTPS for builds)",
      );
    }
  }
  const origin = site ? new URL(site).origin : "";
  const socialMetadata: Plugin = {
    name: "mamihub-social-metadata",
    transformIndexHtml() {
      if (!origin)
        return [
          {
            tag: "meta",
            attrs: { name: "robots", content: "noindex, nofollow" },
            injectTo: "head",
          },
        ];
      const image = `${origin}/assets/images/Tho.png`;
      return [
        {
          tag: "link",
          attrs: { rel: "canonical", href: `${origin}/` },
          injectTo: "head",
        },
        ...Object.entries({
          "og:url": `${origin}/`,
          "og:image": image,
          "og:image:secure_url": image,
          "og:image:type": "image/png",
          "og:image:width": "2000",
          "og:image:height": "2000",
          "og:image:alt": "Linh vật thỏ MamiHub",
        }).map(([property, content]) => ({
          tag: "meta",
          attrs: { property, content },
          injectTo: "head" as const,
        })),
        {
          tag: "meta",
          attrs: { name: "twitter:image", content: image },
          injectTo: "head",
        },
        {
          tag: "meta",
          attrs: { name: "twitter:image:alt", content: "Linh vật thỏ MamiHub" },
          injectTo: "head",
        },
      ];
    },
  };
  return {
    plugins: [react(), tailwindcss(), socialMetadata],
    define: { "import.meta.env.VITE_SITE_URL": JSON.stringify(origin) },
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
  };
});
