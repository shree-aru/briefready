import assert from "node:assert/strict";
import { readFile, stat, readdir } from "node:fs/promises";
import { resolve, sep } from "node:path";

const base = process.env.PAGES_BASE_PATH || "";
const root = resolve("out");
const html = await readFile(resolve(root, "index.html"), "utf8");
assert.match(html, /Review request/);
assert.match(html, /BriefReady/);
const assets = new Set();
function collect(ref, from = base + "/") {
  if (ref.startsWith("data:")) return;
  const url = new URL(ref, "https://example.org" + from);
  assert.equal(url.origin, "https://example.org", "Unexpected external asset");
  assert.ok(url.pathname.startsWith(base + "/"), "Broken project path: " + ref);
  assets.add(url.pathname);
}
for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) collect(m[1]);
for (const file of [
  "worker.min.js",
  "pdf.worker.mjs",
  "eng.traineddata.gz",
  ...["", "simd-", "relaxedsimd-"].map(
    (type) => "tesseract-core-" + type + "lstm.wasm.js",
  ),
])
  collect("reader/" + file);
for (const path of assets) {
  const file = resolve(root, path.slice(base.length + 1));
  assert.ok(file.startsWith(root + sep));
  assert.ok((await stat(file)).size > 0, path);
  if (path.endsWith(".css")) {
    const css = await readFile(file, "utf8");
    for (const match of css.matchAll(/url\(["']?([^"')]+)["']?\)/g))
      collect(match[1], path);
  }
}
for (const suffix of [".js", ".css", ".woff2"]) {
  assert.ok(
    [...assets].some((path) => path.endsWith(suffix)),
    "Missing " + suffix,
  );
}
assert.ok(!(await readdir(root)).includes("api"), "Unexpected API export");
console.log("Verified", assets.size, "asset paths under", base + "/");
