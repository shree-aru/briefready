const resource = () => new URL("./reader/", window.location.href).href;
const sizeLimit = 12 * 1024 * 1024;
type Progress = (s: string) => void;
export async function extract(
  file: File,
  notify: Progress,
  signal: AbortSignal,
) {
  if (file.size > sizeLimit) throw Error("Choose a file under 12 MB.");
  const name = file.name.toLowerCase();
  let text = "";
  if (/\.(txt|md)$/.test(name)) text = await file.text();
  else if (name.endsWith(".docx")) {
    const z = await import("fflate");
    const doc = z.unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: (f) => f.name === "word/document.xml" && f.originalSize < 6000000,
    })["word/document.xml"];
    if (!doc) throw Error("Choose a smaller, unprotected DOCX file.");
    const xml = new DOMParser().parseFromString(
      z.strFromU8(doc),
      "application/xml",
    );
    if (xml.querySelector("parsererror"))
      throw Error("This Word document could not be read.");
    text = Array.from(xml.getElementsByTagNameNS("*", "p"))
      .map((p) =>
        Array.from(p.getElementsByTagNameNS("*", "t"))
          .map((t) => t.textContent)
          .join(""),
      )
      .join("\n");
  } else if (name.endsWith(".pdf")) {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = resource() + "pdf.worker.mjs";
    const loader = pdf.getDocument({
      data: await file.arrayBuffer(),
      isEvalSupported: false,
      useSystemFonts: true,
      useWasm: false,
    });
    try {
      const doc = await loader.promise;
      if (doc.numPages > 30) throw Error("Use a PDF of up to 30 pages.");
      const skipped: number[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        signal.throwIfAborted();
        notify("Reading page " + i + " of " + doc.numPages);
        const page = await doc.getPage(i);
        const items = (await page.getTextContent()).items;
        const pageText = items
          .map((k) => ("str" in k ? k.str + (k.hasEOL ? "\n" : " ") : ""))
          .join("")
          .replace(/ +\n/g, "\n")
          .trim();
        if (!pageText) skipped.push(i);
        text += pageText + "\n\n";
        page.cleanup();
        if (text.length > 120000)
          throw Error("Use a shorter PDF or paste a relevant section.");
      }
      if (skipped.length)
        notify(
          "No readable text on page(s) " +
            skipped.join(", ") +
            ". Import screenshots of those pages separately.",
        );
      else notify("");
    } finally {
      await loader.destroy();
    }
  } else if (/\.(png|webp|jpe?g)$/.test(name)) {
    const im = await createImageBitmap(file);
    const pixels = im.width * im.height;
    im.close();
    if (pixels > 16000000)
      throw Error("Crop the image to under 16 megapixels.");
    notify("Loading the English text reader…");
    const { createWorker, OEM } = await import("tesseract.js");
    const dir = resource();
    const worker = await createWorker("eng", OEM.LSTM_ONLY, {
      workerPath: dir + "worker.min.js",
      workerBlobURL: false,
      langPath: dir.slice(0, -1),
      corePath: dir,
      cacheMethod: "none",
      logger: (m) => {
        if (m.status === "recognizing text")
          notify("Reading screenshot · " + Math.round(100 * m.progress) + "%");
      },
    });
    const stop = () => void worker.terminate();
    try {
      signal.throwIfAborted();
      signal.addEventListener("abort", stop, { once: true });
      const result = await worker.recognize(file);
      text = result.data.text;
      notify(
        "Check the transcription, especially names, numbers and currency.",
      );
    } finally {
      signal.removeEventListener("abort", stop);
      await worker.terminate();
    }
  } else throw Error("Use PDF, DOCX, TXT, Markdown, JPG, PNG or WebP.");
  if (!text.trim())
    throw Error(
      "No text found. Try a clearer screenshot or paste the message.",
    );
  if (text.length > 120000)
    throw Error("Paste a shorter excerpt from this file.");
  return text.trim();
}
