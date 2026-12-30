import { useState, useEffect, useRef } from "react";
import { Upload, ArrowRight } from "lucide-react";
import { LIMIT } from "./review";
export function ImportText({
  useText,
  available,
}: {
  useText: (s: string) => void;
  available: number;
}) {
  const [name, filename] = useState(""),
    [busy, work] = useState(false),
    [status, msg] = useState(""),
    [value, change] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function load(file?: File) {
    if (!file) return;
    controller.current?.abort();
    const c = new AbortController();
    controller.current = c;
    filename(file.name);
    change("");
    work(true);
    msg("Reading locally…");
    let note = "";
    const notify = (s: string) => {
      if (!c.signal.aborted) {
        note = s;
        msg(s);
      }
    };
    try {
      const { extract } = await import("./importer");
      const result = await extract(file, notify, c.signal);
      if (!c.signal.aborted) {
        change(result);
        msg(
          note.startsWith("Check") || note.startsWith("No readable")
            ? note
            : "Check the extracted wording and remove unrelated text.",
        );
      }
    } catch (e) {
      if (!c.signal.aborted)
        msg(
          e instanceof Error &&
            /^(?:Choose|Use |No text|Crop |Paste |This Word)/.test(e.message)
            ? e.message
            : "Couldn’t read this file. Try an unlocked document, a clear screenshot or paste the text.",
        );
    } finally {
      if (!c.signal.aborted) work(false);
    }
  }
  return (
    <>
      <p>
        Read a screenshot, PDF, Word document or text file on this device. Only
        the text you accept enters the review.
      </p>
      <label
        className="dropzone"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void load(e.dataTransfer.files[0]);
        }}
      >
        <Upload />
        <b>{name || "Choose or drop a file"}</b>
        <small>PDF · DOCX · TXT · MD · JPG · PNG · WebP · 12 MB</small>
        <input
          type="file"
          aria-label="Choose document or screenshot"
          accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg,.webp"
          onChange={(e) => {
            void load(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      <p className="note" role="status">
        {status ||
          "Text PDFs up to 30 pages. For scanned documents, use a screenshot. English OCR loads on first use."}
      </p>
      {!busy && name && (
        <>
          <textarea
            className="box"
            value={value}
            aria-label="Extracted text"
            onChange={(e) => change(e.target.value)}
            placeholder="Paste text or try another file."
          />
          <small>
            {value.trim().length.toLocaleString()} /{" "}
            {Math.max(0, available).toLocaleString()}
            {value.trim().length > available
              ? " · Trim to the relevant section."
              : ""}
          </small>
        </>
      )}
      <div className="row lower wrap">
        {busy ? (
          <button
            className="small"
            onClick={() => {
              controller.current?.abort();
              work(false);
              msg("Import cancelled.");
            }}
          >
            Cancel import
          </button>
        ) : (
          <button
            className="primary compact"
            disabled={!value.trim() || value.trim().length > available}
            onClick={() => useText(value.trim())}
          >
            {available < LIMIT ? "Append text" : "Use text"}
            <ArrowRight />
          </button>
        )}
      </div>
    </>
  );
}
