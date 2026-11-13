import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { androidRelease } from "./src/androidRelease";

/** Public deployment settings fail at build time, before shipping broken CTAs. */
function productionMetadata(
  env: Record<string, string>,
  production: boolean,
): Plugin {
  const keys = [
    "VITE_SITE_URL",
    "VITE_API_URL",
    "VITE_MARKETPLACE_URL",
    "VITE_APP_DOWNLOAD_URL",
  ];
  for (const key of keys) {
    const value = env[key]?.trim();
    if (!value) continue;
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      throw new Error(`${key} must be an absolute URL`);
    }
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password
    )
      throw new Error(
        `${key} must be a public HTTP(S) URL without credentials`,
      );
    if (
      production &&
      (url.protocol !== "https:" ||
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
    )
      throw new Error(`${key} must use HTTPS and a public host for production`);
    if (
      (key === "VITE_SITE_URL" || key === "VITE_API_URL") &&
      (url.pathname !== "/" || url.search || url.hash)
    )
      throw new Error(
        `${key} must contain only the origin; /api/feedback is appended to VITE_API_URL`,
      );
  }
  const site = (
    env.VITE_SITE_URL?.trim() || (production ? "https://mamihub.shop" : "")
  ).replace(/\/$/, "");
  return {
    name: "mamihub-production-metadata",
    transformIndexHtml() {
      if (!site)
        return [
          {
            tag: "meta",
            attrs: { name: "robots", content: "noindex, nofollow" },
            injectTo: "head",
          },
        ];
      return [
        {
          tag: "link",
          attrs: { rel: "canonical", href: `${site}/` },
          injectTo: "head",
        },
        {
          tag: "meta",
          attrs: { property: "og:url", content: `${site}/` },
          injectTo: "head",
        },
        {
          tag: "meta",
          attrs: {
            property: "og:image",
            content: `${site}/assets/images/Tho.png`,
          },
          injectTo: "head",
        },
        {
          tag: "meta",
          attrs: { property: "og:image:alt", content: "Linh vật thỏ MamiHub" },
          injectTo: "head",
        },
        ...Object.entries({
          "og:image:secure_url": `${site}/assets/images/Tho.png`,
          "og:image:type": "image/png",
          "og:image:width": "2000",
          "og:image:height": "2000",
        }).map(([property, content]) => ({
          tag: "meta",
          attrs: { property, content },
          injectTo: "head" as const,
        })),
        {
          tag: "meta",
          attrs: {
            name: "twitter:image",
            content: `${site}/assets/images/Tho.png`,
          },
          injectTo: "head",
        },
        {
          tag: "meta",
          attrs: { name: "twitter:image:alt", content: "Linh vật thỏ MamiHub" },
          injectTo: "head",
        },
      ];
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "downloads/android-release.json",
        source: JSON.stringify(
          {
            ...androidRelease,
            url: env.VITE_APP_DOWNLOAD_URL?.trim() || androidRelease.url,
          },
          null,
          2,
        ),
      });
      this.emitFile({
        type: "asset",
        fileName: "robots.txt",
        source: site
          ? `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`
          : "User-agent: *\nDisallow: /\n",
      });
      if (site)
        this.emitFile({
          type: "asset",
          fileName: "sitemap.xml",
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site.replace(/&/g, "&amp;").replace(/</g, "&lt;")}/</loc></url></urlset>\n`,
        });
    },
  };
}

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  return {
    plugins: [
      react(),
      tailwindcss(),
      productionMetadata(env, command === "build"),
    ],
    server: { port: 5174, host: true },
  };
});
