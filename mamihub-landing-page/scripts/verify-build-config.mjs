import { loadConfigFromFile } from "../node_modules/vite/dist/node/index.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
process.chdir(root);
const keys = [
  "VITE_SITE_URL",
  "VITE_API_URL",
  "VITE_MARKETPLACE_URL",
  "VITE_APP_DOWNLOAD_URL",
];
const previous = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
const environment = { command: "build", mode: "production" };
try {
  for (const key of keys) process.env[key] = "";
  let result = await loadConfigFromFile(
    environment,
    path.join(root, "vite.config.ts"),
  );
  let metadata = result.config.plugins
    .flat()
    .find((p) => p.name === "mamihub-production-metadata");
  const defaults = metadata.transformIndexHtml();
  assert(
    defaults.some(
      (t) =>
        t.attrs.rel === "canonical" && t.attrs.href === "https://mamihub.shop/",
    ),
  );
  process.env.VITE_SITE_URL = "https://landing.example.test";
  process.env.VITE_API_URL = "https://api.example.test";
  process.env.VITE_APP_DOWNLOAD_URL = "https://cdn.example.test/mamihub.apk";
  result = await loadConfigFromFile(
    environment,
    path.join(root, "vite.config.ts"),
  );
  metadata = result.config.plugins
    .flat()
    .find((p) => p.name === "mamihub-production-metadata");
  const tags = metadata.transformIndexHtml();
  assert(
    tags.some(
      (t) =>
        t.attrs.rel === "canonical" &&
        t.attrs.href === "https://landing.example.test/",
    ),
  );
  const assets = [];
  metadata.generateBundle.call({ emitFile: (asset) => assets.push(asset) });
  assert(
    assets
      .find((a) => a.fileName === "robots.txt")
      .source.includes("https://landing.example.test/sitemap.xml"),
  );
  assert(
    assets
      .find((a) => a.fileName === "sitemap.xml")
      .source.includes("<loc>https://landing.example.test/</loc>"),
  );
  for (const [key, value] of [
    ["VITE_API_URL", "http://localhost:3000"],
    ["VITE_API_URL", "https://api.example.test/api"],
    ["VITE_APP_DOWNLOAD_URL", "javascript:alert(1)"],
    ["VITE_SITE_URL", "https://user:pass@example.test"],
    ["VITE_MARKETPLACE_URL", "/shop"],
  ]) {
    const previousValue = process.env[key];
    process.env[key] = value;
    await assert.rejects(() =>
      loadConfigFromFile(environment, path.join(root, "vite.config.ts")),
    );
    process.env[key] = previousValue;
  }
  const dist = path.join(root, "dist");
  const html = fs.readFileSync(path.join(dist, "index.html"), "utf8");
  assert(html.includes("https://mamihub.shop/"));
  assert(html.includes('property="og:image"'));
  assert(html.includes('rel="icon"'));
  assert(!html.includes("fonts.googleapis.com"));
  assert(!html.includes("noindex"));
  const scripts = fs
    .readdirSync(path.join(dist, "assets"))
    .filter((x) => x.endsWith(".js"));
  for (const file of scripts) {
    const js = fs.readFileSync(path.join(dist, "assets", file), "utf8");
    assert(
      !js.includes("http://localhost"),
      "production contains development API",
    );
  }
  assert(fs.existsSync(path.join(dist, "robots.txt")));
  assert(fs.existsSync(path.join(dist, "sitemap.xml")));
  console.log(
    "PASS production metadata, HTTPS/origin validation, configured APK URL, robots/sitemap, and no localhost in production JS",
  );
} finally {
  for (const key of keys) {
    if (previous[key] === undefined) delete process.env[key];
    else process.env[key] = previous[key];
  }
}
