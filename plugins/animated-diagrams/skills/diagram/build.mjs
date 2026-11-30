#!/usr/bin/env node
// Validate a scene JSON file and render it into a self-contained player page.
//
//   node build.mjs <scene.json> <out.html> [--standalone]
//
// Default output is an Artifact page body (no <!doctype>/<html>; the Artifact host adds them).
// --standalone wraps it in a full HTML document for opening directly in a browser.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { parseScene } = require(join(here, "scene-parser.cjs"));

const args = process.argv.slice(2);
const standalone = args.includes("--standalone");
const [scenePath, outPath] = args.filter((a) => !a.startsWith("--"));
if (!scenePath || !outPath) {
  console.error("usage: node build.mjs <scene.json> <out.html> [--standalone]");
  process.exit(2);
}

let raw;
try {
  raw = JSON.parse(readFileSync(scenePath, "utf8"));
} catch (e) {
  console.error(`Could not read ${scenePath} as JSON: ${e.message}`);
  process.exit(1);
}

let scene;
try {
  scene = parseScene(raw);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}

const escHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Inside <script type="application/json">, only "</" (and "<!--") can break out.
const sceneJson = JSON.stringify(raw).replace(/</g, "\\u003c");
const parserSrc = readFileSync(join(here, "scene-parser.cjs"), "utf8");

let html = readFileSync(join(here, "player.html"), "utf8")
  .replace("__TITLE__", () => escHtml(scene.title))
  .replace("__SCENE_JSON__", () => sceneJson)
  .replace("/*__PARSER__*/", () => parserSrc);

if (standalone) {
  html = `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n</head>\n<body>\n${html}\n</body>\n</html>\n`;
}

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, html);
const flows = scene.steps.reduce((n, s) => n + s.flows.length, 0);
console.log(`OK  ${outPath}\n    "${scene.title}" · ${scene.layout} · ${scene.nodes.length} nodes · ${scene.edges.length} edges · ${scene.steps.length} steps · ${flows} flows`);
