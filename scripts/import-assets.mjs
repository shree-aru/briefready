import { copyFile, mkdir, readdir } from "node:fs/promises";
const target = "public/reader/";
await mkdir(target, { recursive: true });
const src = "node_modules/";
const copy = (path, file = path.split("/").at(-1)) =>
  copyFile(src + path, target + file);
await Promise.all([
  copy("pdfjs-dist/build/pdf.worker.min.mjs", "pdf.worker.mjs"),
  copy("pdfjs-dist/LICENSE", "PDFjs-license.txt"),
  copy("tesseract.js/LICENSE.md", "Tesseract-license.txt"),
  copy("tesseract.js-core/LICENSE", "Core-license.txt"),
  copy("fflate/LICENSE", "fflate-license.txt"),
  copy("tesseract.js/dist/worker.min.js"),
  copy("@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz"),
  ...(await readdir(src + "tesseract.js-core"))
    .filter((f) => f.endsWith("-lstm.wasm.js"))
    .map((f) => copy("tesseract.js-core/" + f)),
]);
