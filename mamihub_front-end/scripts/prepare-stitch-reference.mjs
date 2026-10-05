import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { execFileSync } from "node:child_process";

const sourceRoot = resolve("../stitch-export/5210084887839302255");
const source = readFileSync(resolve(sourceRoot, "03-home/index.html"), "utf8");
const script = source.match(
  /<script id="tailwind-config">([\s\S]*?)<\/script>/,
)?.[1];
if (!script) throw new Error("Missing original Stitch Tailwind config");
const sandbox = { tailwind: {} };
runInNewContext(script, sandbox);
const config = sandbox.tailwind.config;
const styles = readFileSync("src/styles/globals.css", "utf8");
const palette = Object.fromEntries(
  [...styles.matchAll(/--palette-([\w-]+):\s*(#[\w]+)/g)].map((m) => [
    m[1],
    m[2],
  ]),
);
const aliases = [
  ...styles.matchAll(/--color-([\w-]+):\s*var\(--palette-([\w-]+)\)/g),
];
config.theme.extend.colors = Object.fromEntries(
  aliases.map((m) => [m[1], palette[m[2]]]),
);
config.theme.extend.fontFamily = Object.fromEntries(
  Object.keys(config.theme.extend.fontFamily).map((key) => [
    key,
    ["Be Vietnam Pro", "sans-serif"],
  ]),
);
config.theme.extend.fontFamily.display = ["Baloo Bhaijaan 2", "sans-serif"];
config.theme.extend.fontSize["label-sm"][0] = "12px";
// Preserve the declared 13-unit (52px) avatar size, unsupported by the old CDN defaults.
config.theme.extend.spacing["13"] = "3.25rem";
config.content = [sourceRoot.replaceAll("\\", "/") + "/*/index.html"];
config.safelist = ["font-display", "bg-action"];
mkdirSync("node_modules/.tmp", { recursive: true });
writeFileSync(
  "node_modules/.tmp/stitch-reference.config.cjs",
  "module.exports = " + JSON.stringify(config) + ";",
);
writeFileSync(
  "node_modules/.tmp/stitch-reference.input.css",
  "@tailwind base;\n@tailwind components;\n@tailwind utilities;\n",
);
execFileSync(
  process.execPath,
  [
    "node_modules/tailwindcss-reference/lib/cli.js",
    "-c",
    "node_modules/.tmp/stitch-reference.config.cjs",
    "-i",
    "node_modules/.tmp/stitch-reference.input.css",
    "-o",
    "node_modules/.tmp/stitch-reference.css",
  ],
  { stdio: "inherit" },
);
console.log(
  "Prepared independent Tailwind 3 reference from the 15 untouched Stitch exports.",
);
