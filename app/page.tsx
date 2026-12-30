"use client";
import { useState, useEffect, useRef, useMemo, Fragment } from "react";
import {
  FolderOpen,
  Clipboard,
  Upload,
  Link2,
  Copy,
  X,
  FileText,
  Plus,
  CircleHelp,
  ShieldCheck,
  LockKeyhole,
  Globe2,
  Shapes,
  Smartphone,
  ScanLine,
  MessageSquareText,
  MessagesSquare,
  ListChecks,
  Highlighter,
  CircleCheck,
  CircleDashed,
  CircleAlert,
  TriangleAlert,
  Download,
  Undo2,
  Trash2,
  PenLine,
  RotateCcw,
  Quote,
  Printer,
  Info,
} from "lucide-react";
import { Logo, Bubbles, Marker, Swash } from "./art";
import {
  LIMIT,
  examples,
  changeExample,
  schema,
  fields,
  analyze,
  start,
  sourceName,
  tones,
  labels,
  task,
  type Field,
  type Project,
  type Finding,
} from "./review";
import {
  pairAnswers,
  safeToLink,
  previewReply,
  questionSet,
  recap,
  readDraft,
  type Pair,
} from "./workflow";
import { rowText, textBrief } from "./export";

import {
  ScopeStrip,
  Readiness,
  Estimate,
  History,
  PrintSheet,
  type Panel,
} from "./tools";
import { ImportText } from "./input-tools";
import { Client, Share } from "./client";
import { decode, wrongList, type Packet } from "./sharing";
import { localReview, readyAI } from "./local-ai";
import { choiceLabel, implications } from "./changes";
import { ProjectList } from "./projects-ui";
import {
  readShelf,
  writeShelf,
  empty,
  saveEntry,
  removeEntry,
  type Shelf,
} from "./projects";
import { Guide, Writer, Impact, RiskReview, type Compose } from "./insight-ui";
import { risks } from "./insights";
const samples = [...examples, changeExample];
const ai = process.env.NEXT_PUBLIC_OPTIONAL_AI === "1";
const statuses = ["Confirmed", "Unclear", "Missing"] as const;
const symbols = {
  Confirmed: CircleCheck,
  Unclear: CircleAlert,
  Missing: CircleDashed,
};

type Tab = "Review" | "Brief" | "Questions";
type Modal =
  | Panel
  | "Recent projects"
  | "Draft reply"
  | "Project risks"
  | "Client link"
  | "Import file"
  | "Import reply"
  | "Second review"
  | "How it works"
  | "Privacy & storage"
  | "Add client reply"
  | "Capture a quote"
  | "New request"
  | "Edit original"
  | "Copy text"
  | "Clear draft"
  | "Review changes"
  | "Client recap"
  | "Open saved review"
  | "Undo merge";
function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
function highlights(s: string, src: number, items: Finding[], focus: string) {
  const selected = items.find((x) => x.id === focus && x.src === src);
  const ranges = items.filter((x) => x.src === src);
  const edges = Array.from(
    new Set([
      0,
      s.length,
      ...ranges.flatMap((x) => [x.start, x.start + x.quote.length]),
    ]),
  ).sort((a, b) => a - b);
  return edges.slice(1).map((end, i) => {
    const first = edges[i],
      content = s.slice(first, end),
      has = (x: Finding) => x.start <= first && x.start + x.quote.length >= end;
    const hit =
      selected && has(selected)
        ? selected
        : ranges.find((x) => x.status === "Unclear" && has(x)) ||
          ranges.find(has);
    return hit ? (
      <mark
        key={first}
        className={hit.status + (selected === hit ? " focus" : "")}
        data-active={selected === hit ? "true" : undefined}
      >
        {content}
      </mark>
    ) : (
      <Fragment key={first}>{content}</Fragment>
    );
  });
}
function Editable({
  value,
  onChange,
  label,
  placeholder,
}: {
  value: string;
  onChange: (t: string) => void;
  label: string;
  placeholder?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const e = ref.current;
    if (e) {
      e.style.height = "auto";
      e.style.height = e.scrollHeight + 3 + "px";
    }
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={1}
      maxLength={800}
      aria-label={label}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
export default function Home() {
  const [client, setClient] = useState<Packet | null | undefined>(undefined);
  const [deviceAI, enableDeviceAI] = useState(false);
  const [paper, setPaper] = useState<{ title: string; body: string } | null>(
    null,
  );
  const [input, setInput] = useState(""),
    [p, setP] = useState<Project | null>(null),
    [shelf, setShelf] = useState<Shelf>(empty),
    [saveError, storageError] = useState(false),
    [compose, setCompose] = useState<Compose>({ intent: "Clarify scope" }),
    [topic, setTopic] = useState<string | undefined>(undefined),
    [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("Review"),
    [active, setActive] = useState(""),
    [filter, setFilter] = useState("All");
  const [modal, setModal] = useState<Modal | null>(null),
    [temp, setTemp] = useState(""),
    [toast, setToast] = useState("");
  const [src, setSrc] = useState(0),
    [field, setField] = useState<Field>("deliverable"),
    [uncertain, setUncertain] = useState(false);
  const [more, setMore] = useState(false);
  const [linked, setLinked] = useState<Record<number, boolean>>({});
  const [incoming, setIncoming] = useState<Project | null>(null);
  const [exactOffset, setExactOffset] = useState(-1);
  const fileRef = useRef<HTMLInputElement>(null);
  const [replyQuestion, setReplyQuestion] = useState("");
  const [linkField, setLinkField] = useState<Field | null>(null);
  const [importError, setImportError] = useState("");
  const [undo, setUndo] = useState<Project | null>(null);
  const dialog = useRef<HTMLDialogElement>(null),
    inputEl = useRef<HTMLTextAreaElement>(null);
  const [candidates, setCandidates] = useState<
      { field: Field; quote: string }[]
    >([]),
    [statusText, setStatusText] = useState("");
  function print(title: string, body: string) {
    setPaper({ title, body });
    setModal(null);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        window.addEventListener("afterprint", () => setPaper(null), {
          once: true,
        });
        window.print();
      }),
    );
  }
  async function consult() {
    if (!p) return;
    setStatusText("Checking…");
    setCandidates([]);
    try {
      const result = !ai
        ? { items: await localReview(p.sources[0]) }
        : await (async () => {
            const response = await fetch("/api/suggest", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-BriefReady": "opt-in",
              },
              body: JSON.stringify({ text: p.sources[0] }),
              signal: AbortSignal.timeout(19000),
            });
            if (!response.ok) throw Error();
            return response.json();
          })();
      const eligible = result.items.filter(
        (x: { field: Field; quote: string }) =>
          labels.includes(x.field) &&
          p.sources[0].includes(x.quote) &&
          !items.some((i) => i.field === x.field && i.quote === x.quote),
      );
      setCandidates(eligible);
      setStatusText(
        eligible.length
          ? "Select a suggestion to check it against the source."
          : "No additional matching quotes found.",
      );
    } catch {
      setStatusText(
        "Second review unavailable. Your local review is unchanged.",
      );
    }
  }
  const [example, setExample] = useState(-1);
  useEffect(() => {
    try {
      if (window.location.hash.startsWith("#respond=")) {
        setClient(decode(window.location.hash));
        return;
      }
      if (!ai) void readyAI().then(enableDeviceAI);
      const history = readShelf();
      setShelf(history);
      const current = history.entries.find((e) => e.id === history.active);
      if (current) {
        setP(current.project);
      } else if (
        new URLSearchParams(window.location.search).get("sample") ===
        "scope-change"
      ) {
        setInput(changeExample.text);
        setExample(samples.indexOf(changeExample));
      }
    } catch {
      setToast("Saved draft unavailable. You can start a new review.");
    }
    setReady(true);
  }, []);
  useEffect(() => {
    const change = (e: HashChangeEvent) => {
      if (window.location.hash.startsWith("#respond=")) {
        setModal(null);
        setClient(decode(window.location.hash));
      } else if (new URL(e.oldURL).hash.startsWith("#respond=")) {
        if (!ready) window.location.reload();
        else setClient(undefined);
      }
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, [ready]);
  const remember = !!shelf.active;
  function commit(next: Shelf) {
    try {
      writeShelf(next, shelf);
      setShelf(next);
      storageError(false);
      return true;
    } catch {
      storageError(true);
      setToast("Couldn’t save locally. Download your review before leaving.");
      return false;
    }
  }
  useEffect(() => {
    if (
      ready &&
      p &&
      shelf.active &&
      shelf.entries.find((e) => e.id === shelf.active)?.project !== p
    ) {
      commit(saveEntry(shelf, shelf.active, p));
    }
  }, [ready, p, shelf]);
  function detach(remove = false) {
    return (
      !remember ||
      commit(
        remove ? removeEntry(shelf, shelf.active) : { ...shelf, active: "" },
      )
    );
  }
  function write(c: Compose) {
    setCompose(c);
    open("Draft reply");
  }
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(""), 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  useEffect(() => {
    if (modal) {
      if (dialog.current) dialog.current.scrollTop = 0;
      dialog.current?.showModal();
    } else dialog.current?.close();
  }, [modal]);
  const { items, skipped } = useMemo(
    () => (p ? analyze(p) : { items: [], skipped: 0 }),
    [p],
  );
  const pairs = useMemo(
    () => (p && modal === "Review changes" ? pairAnswers(p, temp) : []),
    [p, modal, temp],
  );
  const direct: Pair | null =
    linkField && temp.trim() && temp.trim().length <= 500 && !pairs.length
      ? {
          field: linkField,
          quote: temp.trim(),
          start: temp.indexOf(temp.trim()),
          number: 0,
          text: replyQuestion,
          topic,
        }
      : null;
  const choices = direct ? [direct] : pairs;
  const preview = useMemo(
    () =>
      p &&
      modal === "Review changes" &&
      temp.trim() &&
      p.sources.length < 12 &&
      !wrongList(temp, p.sent, p.sentKey)
        ? previewReply(
            p,
            temp,
            choices.filter((x) => linked[x.number]),
          )
        : null,
    [p, temp, modal, linked, linkField],
  );
  const changes = preview?.items || [];
  const warnings = useMemo(() => (p ? risks(p, items) : []), [p, items]);
  const conflicts = items.filter((x) => x.conflict);
  const pending = items.filter((x) => x.pending);
  const tone = p?.tone || "Friendly",
    custom = p?.custom || {};
  const {
    all: rows,
    visible,
    selected,
    outgoing,
    numbered,
    greeting,
    instruction,
  } = questionSet(p || start("Draft"), items, more);
  function copyQuestions(markdown = false) {
    if (!p || !selected.length) return;
    set({ sent: selected, sentKey: "" });
    copy(markdown ? numbered : outgoing);
  }
  function saveDraft() {
    if (!p) return;
    download(
      new Blob([JSON.stringify({ app: "BriefReady", version: 4, review: p })], {
        type: "application/json",
      }),
      "BriefReady-" +
        (p.title.replace(/[^a-z0-9]+/gi, "-").slice(0, 50) || "review") +
        ".json",
    );
  }
  async function restoreFile(file?: File) {
    if (!file) return;
    try {
      if (file.size > 2000000) throw Error();
      const data = readDraft(await file.text());
      setIncoming(data);
      setImportError("");
      open("Open saved review");
    } catch {
      setImportError(
        "Choose an unmodified BriefReady review file (.json) under 2 MB.",
      );
    }
    if (fileRef.current) fileRef.current.value = "";
  }
  function askOne(f: Field, question: string, id?: string) {
    open("Add client reply");
    setLinkField(f);
    setReplyQuestion(question);
    if (id?.startsWith("guide:")) setTopic(id);
  }
  const sample = samples.find((e) => e.text === p?.sources[0]);
  const set = (props: Partial<Project>) => {
    if (p) setP({ ...p, ...props });
  };
  function open(name: Modal, value = "") {
    setTemp(value);
    if (name === "Add client reply") {
      setLinked({});
      setLinkField(null);
      setTopic(undefined);
      setReplyQuestion("");
    }
    setImportError("");
    if (name === "Capture a quote") setExactOffset(-1);
    setModal(name);
  }
  function reset(project: Project | null) {
    setP(project);
    setInput("");
    setActive("");
    setFilter("All");
    setTab("Review");
    setModal(null);
    setUndo(null);

    setMore(false);
    setExample(-1);
    window.scrollTo(0, 0);
  }
  function review(s: string) {
    if (!s.trim()) {
      inputEl.current?.focus();
      setToast("Paste a request or choose an example first.");
      return;
    }
    const next = start(s);
    if (p && modal === "Edit original") {
      next.clientName = p.clientName;
      next.title = p.title;
      next.profile = p.profile;
    }
    reset(next);
  }
  async function paste() {
    try {
      const value = await navigator.clipboard.readText();
      if (value.length > LIMIT) {
        setToast("Choose a shorter request of up to 6,000 characters.");
        return;
      }
      if (!value.trim()) throw Error();
      setInput(value.replace(/\r\n?/g, "\n"));
      setExample(-1);
      inputEl.current?.focus();
    } catch {
      setToast("Use ⌘V or Ctrl+V in the request box to paste.");
      inputEl.current?.focus();
    }
  }
  async function copy(s: string) {
    try {
      await navigator.clipboard.writeText(s);
      setToast("Copied to clipboard");
    } catch {
      open("Copy text", s);
    }
  }
  function reveal(x: Finding) {
    setActive(x.id);
    requestAnimationFrame(() =>
      document.querySelector("mark[data-active]")?.scrollIntoView({
        block: "center",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      }),
    );
  }
  function capture(f: Field = "other", n = (p?.sources.length || 1) - 1) {
    setField(f);
    setSrc(n);
    setUncertain(false);
    const sel = window.getSelection()?.toString() || "";
    open(
      "Capture a quote",
      p?.sources[n]?.includes(sel) ? sel.slice(0, 500) : "",
    );
  }
  function edit(id: string, val?: string) {
    if (!p) return;
    const edits = { ...p.edits };
    if (val === undefined) delete edits[id];
    else edits[id] = val;
    set({ edits });
  }
  function applyReply() {
    if (!p || !temp.trim()) return;
    if (!preview) return;
    setUndo(p);
    setP(preview.next);
    setActive("");
    setFilter(
      preview.items.some((x) => x.conflict || x.pending) ? "Unclear" : "All",
    );
    setTab("Review");
    setModal(null);
    setToast(
      "Reply merged. " +
        (preview.closed.length
          ? preview.closed.length + " question(s) answered."
          : "Check the updated review."),
    );
    window.scrollTo(0, 0);
  }
  function checklistRow(id: string, s: string, original?: Finding, i?: number) {
    if (!p) return null;
    const own =
      i !== undefined ||
      p.edits[id] !== undefined ||
      !!(original && p.edits[original.id] !== undefined);
    return (
      <div className="task" key={id}>
        <input
          aria-label={"Complete " + s}
          type="checkbox"
          checked={!!p.checks[id]}
          onChange={() => set({ checks: { ...p.checks, [id]: !p.checks[id] } })}
        />
        <div className="min-w-0 grow">
          <Editable
            label="Checklist item"
            value={s}
            placeholder="Describe the task"
            onChange={(v) =>
              i !== undefined
                ? set({ extra: p.extra.map((t, j) => (j === i ? v : t)) })
                : edit(id, v)
            }
          />
          {own && <small>Added by you</small>}
        </div>
        {i !== undefined ? (
          <button
            className="icon"
            aria-label="Remove task"
            onClick={() => {
              const checks = { ...p.checks };
              for (let j = i; j < p.extra.length; j++)
                checks["own:" + j] = !!checks["own:" + (j + 1)];
              set({ checks, extra: p.extra.filter((_, j) => j !== i) });
            }}
          >
            <Trash2 />
          </button>
        ) : (
          p.edits[id] !== undefined && (
            <button
              className="icon"
              aria-label="Restore item"
              onClick={() => edit(id)}
            >
              <Undo2 />
            </button>
          )
        )}
      </div>
    );
  }
  const captureIndex =
    exactOffset >= 0 &&
    p?.sources[src]?.slice(exactOffset, exactOffset + temp.length) === temp
      ? exactOffset
      : (p?.sources[src]?.indexOf(temp) ?? -1);
  if (client !== undefined)
    return <Client key={window.location.hash} data={client} />;
  const goChanges = () => {
    setModal(null);
    setTab("Review");
    setFilter("Unclear");
    requestAnimationFrame(() =>
      document.querySelector(".result")?.scrollIntoView(),
    );
  };
  return (
    <>
      <input
        hidden
        type="file"
        accept=".json,application/json"
        ref={fileRef}
        aria-label="Open review file"
        onChange={(e) => restoreFile(e.target.files?.[0])}
      />
      <header>
        <div className="nav">
          <div className="brand">
            <Logo />
            BriefReady
          </div>
          <div className="actions">
            <button
              className="quiet"
              aria-label="Recent projects"
              onClick={() => open("Recent projects")}
            >
              <FolderOpen />
              <span>Projects</span>
            </button>
            <button
              aria-label="How it works"
              className="quiet"
              onClick={() => open("How it works")}
            >
              <CircleHelp />
              <span>How it works</span>
            </button>
            <i />
            <button
              aria-label="Privacy and storage"
              className="quiet"
              onClick={() => open("Privacy & storage")}
            >
              <ShieldCheck />
              <span>
                {saveError
                  ? "Save failed"
                  : remember && p
                    ? "Saved locally"
                    : ai
                      ? "Privacy"
                      : "Local only"}
              </span>
            </button>
          </div>
        </div>
      </header>
      {!p ? (
        <main className="home" data-sampled={example >= 0 || undefined}>
          <div className="hero">
            <Bubbles />
            <h1>
              Turn a client request
              <br />
              into a{" "}
              <span>
                clear brief
                <Swash />
              </span>
              .
            </h1>
            <Marker key={example} />
          </div>
          <p className="subtitle">
            Spot vague language, find missing details, and get questions to send
            back.
          </p>
          <section className="composer">
            <div className="row between composerTop">
              <label htmlFor="request">
                <MessageSquareText />
                Client request
              </label>
              <div className="row">
                {input && (
                  <button
                    className="quiet"
                    onClick={() => {
                      setInput("");
                      setExample(-1);
                      inputEl.current?.focus();
                    }}
                  >
                    Clear
                  </button>
                )}
                <button
                  className="small"
                  onClick={() => open("Import file")}
                  aria-label="Import file"
                  title="Import a screenshot, PDF, Word or text file"
                >
                  <Upload />
                  <span>Import</span>
                </button>
                <button className="small" onClick={paste}>
                  <Clipboard />
                  Paste
                </button>
              </div>
            </div>
            <textarea
              id="request"
              ref={inputEl}
              maxLength={LIMIT}
              value={input}
              onPaste={(e) => {
                if (
                  e.clipboardData.getData("text").length +
                    input.length -
                    (e.currentTarget.selectionEnd -
                      e.currentTarget.selectionStart) >
                  LIMIT
                ) {
                  e.preventDefault();
                  setToast(
                    "Paste up to 6,000 characters. Your message was not truncated.",
                  );
                }
              }}
              onChange={(e) => {
                setExample(-1);
                setInput(e.target.value);
              }}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter")
                  review(input);
              }}
              placeholder="Paste a client’s email, chat message, or project request here…"
            />
            <div className="row between bottom">
              <span className="count">
                {input.length.toLocaleString("en-US")} / 6,000
              </span>
              <button className="primary" onClick={() => review(input)}>
                <ScanLine />
                Review request
              </button>
            </div>
          </section>
          <div className="samples">
            <span>Try an example</span>
            {samples.map((ex, i) => {
              const Icon = [
                Globe2,
                Shapes,
                Smartphone,
                MessageSquareText,
                LockKeyhole,
              ][i];
              return (
                <button
                  key={ex.name}
                  aria-pressed={example === i}
                  className={"chip chip" + i + (example === i ? " picked" : "")}
                  onClick={() => {
                    setInput(ex.text);
                    setExample(i);
                    inputEl.current?.focus();
                  }}
                >
                  <Icon />
                  {ex.name}
                </button>
              );
            })}
          </div>
          <div className="private">
            <LockKeyhole />
            {ai
              ? "Local by default. A second review with Groq is optional."
              : "Your text stays in this browser. No sign-in required."}
          </div>
        </main>
      ) : (
        <main className="workspace">
          {remember && p.title !== "Project brief" && (
            <small className="openProject">{p.title}</small>
          )}
          <div className="row between heading">
            <h1>
              Brief{" "}
              <span>
                review
                <Swash />
              </span>
            </h1>
            <div className="row">
              <button
                className="quiet"
                aria-label="Save review file"
                title="Save a review to open later"
                onClick={saveDraft}
              >
                <Download />
                <span className="saveword">Save review</span>
              </button>
              <button className="small" onClick={() => open("New request")}>
                <Plus />
                New request
              </button>
            </div>
          </div>
          {saveError && (
            <div className="notice">
              Autosave failed. Download a review before leaving. Another tab may
              have changed these projects or storage may be full.
            </div>
          )}
          <ScopeStrip
            p={p}
            items={items}
            show={open}
            riskCount={warnings.length}
            urgent={warnings.some((x) => x.level === "High")}
            risk={() => open("Project risks")}
            write={() =>
              write({
                intent: pending.some((x) => !x.swap?.removal)
                  ? "Quote extra work"
                  : "Clarify scope",
              })
            }
          />
          <div className="split">
            <aside className="sheet source">
              <div className="row between bar">
                <h2>
                  <MessageSquareText />
                  Client request
                </h2>
                <button
                  className="quiet"
                  disabled={!!p.versions.length}
                  title={
                    p.versions.length
                      ? "Original locked. Add a reply to change the draft."
                      : "Edit original"
                  }
                  onClick={() => open("Edit original", p.sources[0])}
                >
                  <PenLine />
                  {p.versions.length ? "Locked" : "Edit"}
                </button>
              </div>
              <div className="sourcebody">
                {p.sources.map((s, i) => (
                  <section key={i}>
                    {i > 0 && <h3>{sourceName(i)}</h3>}
                    <p>{highlights(s, i, items, active)}</p>
                  </section>
                ))}
              </div>
              <div className="sourceactions">
                <button className="quiet" onClick={() => capture()}>
                  <Highlighter />
                  Capture a quote
                </button>
                <button
                  className="primary compact"
                  disabled={p.sources.length >= 12}
                  onClick={() => open("Add client reply")}
                >
                  <Plus />
                  Add reply
                </button>
              </div>
              {(ai || deviceAI) && (
                <button
                  className="small undo"
                  onClick={() => {
                    setCandidates([]);
                    setStatusText("");
                    open("Second review");
                  }}
                >
                  {ai
                    ? "Check for missed details with Groq"
                    : "Check with on-device AI"}
                </button>
              )}
              {undo && (
                <button
                  className="quiet undo"
                  onClick={() => open("Undo merge")}
                >
                  <Undo2 />
                  Undo last merge
                </button>
              )}
              <div className="footnote">
                <Info />
                Check the highlights against the full message. Capture any
                details the rules missed.
              </div>
            </aside>
            <section className="sheet result">
              <div className="tabs" aria-label="Review sections">
                {(["Review", "Brief", "Questions"] as const).map((name, i) => {
                  const Icon = [ScanLine, FileText, MessagesSquare][i];
                  return (
                    <button
                      key={name}
                      aria-pressed={tab === name}
                      onClick={() => setTab(name)}
                    >
                      <Icon />
                      {name}
                      {i === 2 && <sup>{rows.length}</sup>}
                    </button>
                  );
                })}
              </div>
              {tab === "Review" && (
                <div key={tab} className="pane">
                  {skipped > 0 && (
                    <div className="notice">
                      {skipped} instruction-like passage(s) skipped. Review the
                      original.
                    </div>
                  )}
                  {pending.length > 0 && (
                    <div className="notice">
                      <Info />
                      Proposed changes stay separate until you accept them.{" "}
                      {pending.some((x) => !x.swap?.removal) && (
                        <button
                          className="small"
                          onClick={() => open("Quote separately")}
                        >
                          Estimate cost
                        </button>
                      )}
                      {filter !== "Unclear" && (
                        <button
                          className="small"
                          onClick={() => setFilter("Unclear")}
                        >
                          Review
                        </button>
                      )}
                    </div>
                  )}
                  {conflicts.length > 0 && (
                    <div className="notice">
                      <TriangleAlert />
                      Conflicting statements found. Choose a quote only after
                      checking with the client.{" "}
                      {filter !== "Unclear" && (
                        <button
                          className="small"
                          onClick={() => setFilter("Unclear")}
                        >
                          View
                        </button>
                      )}
                    </div>
                  )}
                  {Object.keys(p.picks).length > 0 && (
                    <button
                      className="quiet"
                      onClick={() => set({ picks: {} })}
                    >
                      <RotateCcw />
                      Reopen resolved conflicts
                    </button>
                  )}
                  {Object.values(p.dismissed).some(Boolean) && (
                    <button
                      className="quiet"
                      onClick={() => set({ dismissed: {}, picks: {} })}
                    >
                      <RotateCcw />
                      Restore dismissed findings
                    </button>
                  )}
                  <div className="filters">
                    <button
                      className={filter === "All" ? "selected" : ""}
                      onClick={() => setFilter("All")}
                    >
                      All
                    </button>
                    {statuses.map((s) => {
                      const Icon = symbols[s];
                      return (
                        <button
                          key={s}
                          className={s + (filter === s ? " selected" : "")}
                          onClick={() => setFilter(filter === s ? "All" : s)}
                        >
                          <Icon />
                          {s}{" "}
                          <b>{items.filter((x) => x.status === s).length}</b>
                        </button>
                      );
                    })}
                  </div>
                  {statuses.map((s) => {
                    const list = items
                      .filter((x) => x.status === s)
                      .sort(
                        (a, b) => Number(!!b.conflict) - Number(!!a.conflict),
                      );
                    if (filter !== "All" && s !== filter) return null;
                    if (!list.length)
                      return filter === s ? (
                        <p key={s} className="note">
                          No {s.toLowerCase()} items found.
                        </p>
                      ) : null;
                    const Icon = symbols[s];
                    return (
                      <section className="group" key={s}>
                        <h3>
                          <span className={"stamp " + s}>
                            <Icon />
                          </span>
                          {s}
                        </h3>
                        {list.map((x) => (
                          <div
                            key={x.id}
                            className={
                              "finding " + (active === x.id ? "chosen" : "")
                            }
                          >
                            <button
                              className="evidence"
                              onClick={() =>
                                x.src < 0 ? capture(x.field) : reveal(x)
                              }
                            >
                              <b>
                                {fields[x.field][0]}{" "}
                                {x.conflict && (
                                  <span className="conflict">
                                    Conflict
                                    {x.group.startsWith("scope:")
                                      ? " · " + x.group.slice(6)
                                      : ""}
                                  </span>
                                )}
                              </b>
                              <span>
                                {x.quote
                                  ? "“" + x.quote + "”"
                                  : fields[x.field][1]}
                              </span>
                              {x.swap && (
                                <small>
                                  {x.swap.removal ? "Remove" : "Replace"} “
                                  {x.swap.original}” ·{" "}
                                  {sourceName(x.swap.originalSrc)}
                                  {x.pending ? " · " + implications(x) : ""}
                                </small>
                              )}
                              {x.src >= 0 && (
                                <small>
                                  <Quote />
                                  {sourceName(x.src)}
                                  {x.manual ? " · Selected by you" : ""}
                                  {x.why ? " · " + x.why : ""}
                                </small>
                              )}
                            </button>
                            {x.pending ? (
                              <div className="decision">
                                <button
                                  className="small"
                                  onClick={() => {
                                    set({
                                      pending: { ...p.pending, [x.id]: false },
                                    });
                                    setFilter("All");
                                    setToast(
                                      x.swap
                                        ? "Scope change accepted. Check the acceptance criteria."
                                        : "Included in the checklist.",
                                    );
                                  }}
                                >
                                  {choiceLabel(x)}
                                </button>
                                <button
                                  className="quiet tiny"
                                  onClick={() => {
                                    set({
                                      dismissed: {
                                        ...p.dismissed,
                                        [x.id]: true,
                                      },
                                    });
                                    setToast(
                                      "Left out of this brief. The source is unchanged.",
                                    );
                                  }}
                                >
                                  Leave out
                                </button>
                              </div>
                            ) : x.conflict ? (
                              <button
                                className="small"
                                onClick={() => {
                                  set({
                                    picks: { ...p.picks, [x.group]: x.id },
                                    pending: { ...p.pending, [x.id]: false },
                                    holds: { ...p.holds, [x.id]: false },
                                  });
                                  setFilter("All");
                                  setToast("Quote chosen for the brief.");
                                }}
                              >
                                Use quote
                              </button>
                            ) : x.src < 0 ? (
                              <button
                                className="icon"
                                title="Find in source"
                                aria-label={"Capture " + fields[x.field][0]}
                                onClick={() => capture(x.field)}
                              >
                                <Plus />
                              </button>
                            ) : x.manual ? (
                              <button
                                className="icon"
                                aria-label="Remove captured quote"
                                onClick={() =>
                                  set({
                                    manual: p.manual.filter(
                                      (m) =>
                                        m.src !== x.src ||
                                        m.start !== x.start ||
                                        m.field !== x.field,
                                    ),
                                  })
                                }
                              >
                                <Trash2 />
                              </button>
                            ) : s === "Confirmed" || p.holds[x.id] ? (
                              <div className="decision">
                                <button
                                  className="quiet tiny"
                                  onClick={() => {
                                    set({
                                      holds: {
                                        ...p.holds,
                                        [x.id]: !p.holds[x.id],
                                      },
                                    });
                                    setFilter("All");
                                    setToast(
                                      p.holds[x.id]
                                        ? "Restored"
                                        : "Moved to Unclear",
                                    );
                                  }}
                                >
                                  {p.holds[x.id] ? "Restore" : "Flag unclear"}
                                </button>
                                {p.holds[x.id] && (
                                  <button
                                    className="quiet tiny"
                                    onClick={() =>
                                      set({
                                        dismissed: {
                                          ...p.dismissed,
                                          [x.id]: true,
                                        },
                                      })
                                    }
                                  >
                                    Dismiss
                                  </button>
                                )}
                              </div>
                            ) : (
                              <button
                                className="quiet tiny"
                                disabled={p.sources.length >= 12}
                                onClick={() =>
                                  askOne(
                                    x.field,
                                    rows.find((q) => q.field === x.field)
                                      ?.text || fields[x.field][1],
                                  )
                                }
                              >
                                Add reply
                              </button>
                            )}
                          </div>
                        ))}
                      </section>
                    );
                  })}
                  <button
                    className="primary compact"
                    onClick={() => {
                      setTab("Brief");
                      document
                        .querySelector(".result")
                        ?.scrollIntoView({ block: "start" });
                    }}
                  >
                    <FileText />
                    Open draft brief
                  </button>
                </div>
              )}
              {tab === "Brief" && (
                <div key={tab} className="pane">
                  <div className="row between wrap">
                    <h2>Editable brief</h2>
                    <button
                      className="primary compact"
                      onClick={() => copy(textBrief(p, items, false))}
                    >
                      <Copy />
                      Copy brief
                    </button>
                  </div>
                  <div className="export">
                    <button
                      onClick={() => open("Client recap", recap(p, items))}
                    >
                      <MessageSquareText />
                      Client recap
                    </button>
                    <button onClick={() => copy(textBrief(p, items, true))}>
                      Copy Markdown
                    </button>
                    <button
                      onClick={() =>
                        download(
                          new Blob([textBrief(p, items, true)], {
                            type: "text/markdown",
                          }),
                          "BriefReady.md",
                        )
                      }
                    >
                      <Download />
                      Save .md
                    </button>
                    <button onClick={() => open("Client link")}>
                      <Link2 />
                      Client link
                    </button>
                    <button
                      onClick={() =>
                        print("Project brief", textBrief(p, items, false))
                      }
                    >
                      <Printer />
                      Print / PDF
                    </button>
                  </div>
                  <input
                    className="titleinput"
                    aria-label="Brief title"
                    maxLength={150}
                    value={p.title}
                    onChange={(e) => set({ title: e.target.value })}
                  />
                  {p.title !== "Project brief" && <small>Added by you</small>}
                  <p className="note">
                    Edit any field below. Your changes stay separate from the
                    client’s words.
                  </p>
                  {statuses.map((s) => (
                    <Fragment key={s}>
                      {items.some((x) => x.status === s) && (
                        <h3 className="subhead">{s}</h3>
                      )}
                      {items
                        .filter((x) => x.status === s)
                        .map((x) => (
                          <div className="field" key={x.id}>
                            <div className="row between">
                              <b>{fields[x.field][0]}</b>
                              {p.edits[x.id] !== undefined ? (
                                <button
                                  className="quiet tiny"
                                  onClick={() => edit(x.id)}
                                >
                                  <Undo2 />
                                  Restore
                                </button>
                              ) : (
                                x.src >= 0 && (
                                  <button
                                    className="quiet tiny"
                                    onClick={() => reveal(x)}
                                  >
                                    <Quote />
                                    {sourceName(x.src)}
                                  </button>
                                )
                              )}
                            </div>
                            <Editable
                              label={fields[x.field][0]}
                              value={p.edits[x.id] ?? rowText(x)}
                              onChange={(v) => edit(x.id, v)}
                            />
                            {p.edits[x.id] !== undefined && (
                              <small>
                                Added by you
                                {x.status !== "Confirmed"
                                  ? " · To be confirmed"
                                  : ""}
                              </small>
                            )}
                            {x.quote &&
                              (x.status !== "Confirmed" ||
                                p.edits[x.id] !== undefined) && (
                                <small>“{x.quote}”</small>
                              )}
                          </div>
                        ))}
                    </Fragment>
                  ))}
                  <h3 className="subhead">
                    <ListChecks />
                    Deliverables checklist
                  </h3>
                  {(pending.length > 0 || conflicts.length > 0) && (
                    <p className="note">
                      Unresolved changes are excluded from the checklist.{" "}
                      <button
                        className="quiet"
                        onClick={() => {
                          setTab("Review");
                          setFilter("Unclear");
                          document.querySelector(".result")?.scrollIntoView();
                        }}
                      >
                        Review changes
                      </button>
                    </p>
                  )}
                  {!items.some(task) && !p.extra.length && (
                    <p className="note">To be confirmed</p>
                  )}
                  {items
                    .filter(task)
                    .map((x) =>
                      checklistRow(
                        "task:" + x.id,
                        p.edits["task:" + x.id] ?? p.edits[x.id] ?? x.quote,
                        x,
                      ),
                    )}
                  {p.extra.map((s, i) =>
                    checklistRow("own:" + i, s, undefined, i),
                  )}
                  <button
                    className="small"
                    disabled={p.extra.length >= 100}
                    onClick={() => set({ extra: [...p.extra, ""] })}
                  >
                    <Plus />
                    Add task
                  </button>
                </div>
              )}
              {tab === "Questions" && (
                <div key={tab} className="pane">
                  <div className="row between wrap">
                    <h2>Client questions</h2>
                    <button
                      className="primary compact"
                      disabled={!selected.length}
                      onClick={() => copyQuestions()}
                    >
                      <Copy />
                      Copy questions
                    </button>
                  </div>
                  <p className="note">
                    Choose what to ask. Copy the list, then paste numbered
                    replies to match answers to these questions.
                  </p>
                  <button
                    className="quiet createLink"
                    onClick={() => open("Client link")}
                  >
                    <Link2 />
                    Create client link
                  </button>
                  <Guide p={p} edit={set} />
                  <div className="tones" data-tone={tone}>
                    {tones.map((t) => (
                      <button
                        key={t}
                        aria-label={t + " tone"}
                        aria-pressed={t === tone}
                        onClick={() => set({ tone: t })}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  {greeting && selected.length > 0 && <p>{greeting}</p>}
                  {!visible.length && (
                    <p>
                      No open questions detected. Double-check the original
                      before sending.
                    </p>
                  )}
                  {visible.map((r, i) => (
                    <div className="question" key={r.id}>
                      <input
                        type="checkbox"
                        aria-label={"Include " + r.topic + " question"}
                        checked={!p.muted[r.id]}
                        onChange={() =>
                          set({ muted: { ...p.muted, [r.id]: !p.muted[r.id] } })
                        }
                      />
                      <div className="min-w-0 grow">
                        <div className="row between">
                          <small>
                            {selected.findIndex((q) => q.id === r.id) >= 0
                              ? selected.findIndex((q) => q.id === r.id) +
                                1 +
                                ". "
                              : "Omitted · "}
                            {r.topic}
                          </small>
                          <button
                            className="quiet tiny"
                            disabled={p.sources.length >= 12}
                            onClick={() =>
                              askOne(r.field, custom[r.id] ?? r.text, r.id)
                            }
                          >
                            Add answer
                          </button>
                          {custom[r.id] !== undefined && (
                            <button
                              className="quiet tiny"
                              onClick={() => {
                                const next = { ...custom };
                                delete next[r.id];
                                set({ custom: next });
                              }}
                            >
                              Restore
                            </button>
                          )}
                        </div>
                        <Editable
                          label={"Question " + (i + 1)}
                          value={custom[r.id] ?? r.text}
                          onChange={(v) =>
                            set({ custom: { ...custom, [r.id]: v } })
                          }
                        />
                      </div>
                    </div>
                  ))}
                  {instruction && <small>{instruction}</small>}
                  {rows.length > 7 && (
                    <button className="quiet" onClick={() => setMore(!more)}>
                      {more
                        ? "Show top 7"
                        : "Show all " + rows.length + " questions"}
                    </button>
                  )}
                  <div className="row between wrap lower">
                    <button
                      className="small"
                      disabled={!selected.length}
                      onClick={() => copyQuestions(true)}
                    >
                      Copy Markdown
                    </button>
                    <button
                      className="small"
                      disabled={p.sources.length >= 12}
                      onClick={() => open("Add client reply")}
                    >
                      <Plus />
                      Add client reply
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
          <PrintSheet
            title={paper?.title || "Project brief"}
            body={paper?.body ?? textBrief(p, items, false)}
          />
        </main>
      )}
      <dialog
        ref={dialog}
        aria-label={modal || "Options"}
        onCancel={(event) => {
          event.preventDefault();
          setModal(modal === "Import reply" ? "Add client reply" : null);
        }}
        onClick={(e) => {
          if (e.target === dialog.current)
            setModal(modal === "Import reply" ? "Add client reply" : null);
        }}
      >
        <div className="dialogbody">
          <div className="row between">
            <h2>{modal}</h2>
            <button
              className="icon"
              aria-label="Close"
              onClick={() =>
                setModal(modal === "Import reply" ? "Add client reply" : null)
              }
            >
              <X />
            </button>
          </div>
          {modal === "Recent projects" && (
            <ProjectList
              p={p}
              active={shelf.active}
              shelf={shelf}
              commit={commit}
              dirty={!!input || (!!p && !remember) || saveError}
              resume={(next, id) => {
                if (id === shelf.active) {
                  setP(next);
                  setModal(null);
                } else reset(next);
                setToast("Project open · autosave on");
              }}
              download={download}
              close={() => setModal(null)}
              saveFile={saveDraft}
            />
          )}
          {p && modal === "Project risks" && (
            <RiskReview
              p={p}
              items={items}
              write={write}
              go={goChanges}
              quote={() => open("Quote separately")}
              show={(x) => {
                goChanges();
                reveal(x);
              }}
            />
          )}
          {p && modal === "Draft reply" && (
            <Writer
              p={p}
              items={items}
              initial={compose}
              copy={copy}
              print={(s) => print("Client message", s)}
              quote={() => open("Quote separately")}
            />
          )}
          {p && modal === "Project readiness" && (
            <Readiness
              p={p}
              edit={set}
              go={() => {
                setModal(null);
                setTab("Questions");
                requestAnimationFrame(() =>
                  document.querySelector(".result")?.scrollIntoView(),
                );
              }}
            />
          )}
          {p && modal === "Scope Lock" && (
            <History
              p={p}
              items={items}
              show={open}
              save={saveDraft}
              print={print}
              review={goChanges}
              reply={() => open("Add client reply")}
              lock={(v) => {
                setP(v);
                setUndo(null);
                setModal(null);
                setToast(
                  "Scope v" +
                    v.versions.length +
                    " locked. Save your review to keep it.",
                );
              }}
            />
          )}
          {p && modal === "Quote separately" && (
            <Estimate
              p={p}
              edit={set}
              items={items}
              show={open}
              print={(s) => print("Change estimate", s)}
            />
          )}
          {p && modal === "Client link" && (
            <Share
              selection={selected}
              items={items}
              onShare={(sentKey) => set({ sent: selected, sentKey })}
            />
          )}
          {(modal === "Import file" || modal === "Import reply") && (
            <ImportText
              available={
                LIMIT -
                ((modal === "Import file" ? input : temp).length || -1) -
                1
              }
              useText={(s) => {
                if (modal === "Import file") {
                  setInput(input ? input + "\n" + s : s);
                  setExample(-1);
                  setModal(null);
                } else {
                  setTemp(temp ? temp + "\n" + s : s);
                  setModal("Add client reply");
                }
              }}
            />
          )}
          {modal === "Second review" && p && (ai || deviceAI) && (
            <>
              <p>
                {ai
                  ? "Send the original request to this server and Groq for a second review? Only proceed with permission. Remove private information first. Replies and edits stay local."
                  : "Use the language model already available in this browser to check the original request. Only exact quotes are shown. Check their meaning before adding them."}
              </p>
              <button
                className="primary compact"
                disabled={statusText === "Checking…"}
                onClick={consult}
              >
                {ai ? "Send request to Groq" : "Run on device"}
              </button>
              <p role="status">{statusText}</p>
              {candidates.map((x, i) => (
                <button
                  className="quiet"
                  key={i}
                  onClick={() => {
                    setField(x.field);
                    setSrc(0);
                    setUncertain(true);
                    open("Capture a quote", x.quote);
                  }}
                >
                  {fields[x.field][0]} · “{x.quote}”
                </button>
              ))}
            </>
          )}
          {modal === "How it works" && (
            <>
              <h3>1. Paste a message or import a file</h3>
              <p>
                Import a screenshot, PDF, Word document or text file. Check the
                extracted text before you use it, especially dates and amounts.
                The review understands English and some common Hinglish phrases.
              </p>
              <h3>2. Check the client’s words</h3>
              <p>
                Click a finding to highlight its source. Flag a mistake or use
                Capture a quote to add a missed detail. Click the readiness
                percentage to see which decisions still need answers.
              </p>
              <h3>3. Ask, then merge</h3>
              <p>
                In Questions, copy the questions or create a client link. Anyone
                with the link can read what you include. Ask the client to copy
                their response back into your chat. Paste it into Add reply and
                check the matches before merging.
              </p>
              <h3>4. Keep extra work separate</h3>
              <p>
                Try the Scope change sample. Choose Lock scope, check the
                statements and lock version 1. Under Add reply, try the sample
                reply, review the changes and merge it. Choose Quote separately
                to price the new work using your own hours and rate.
              </p>
              <h3>5. Share or save</h3>
              <p>
                Share a Client recap from Brief to leave out private edits. Open
                a locked version to print it or save it as a PDF. Use Save
                review to keep an editable copy. Reopen it from the shield in
                the top bar.
              </p>
              <h3>6. Check risks and draft a reply</h3>
              <p>
                Open Risks for the reasons behind each flag. In Questions,
                choose a project type and add relevant topics. Use Draft reply
                to prepare a message, then edit it before sharing.
              </p>
              <h3>7. Resume a project</h3>
              <p>
                Projects lets you name a review, save it on this device and find
                it by client or project. Back up all projects before clearing
                browser data.
              </p>
              <small>BriefReady 4.0 · CypherSquad</small>
            </>
          )}
          {modal === "Privacy & storage" && (
            <>
              <p>
                English and limited Hinglish rules run on this device. Import
                reads files locally. Client links contain the selected questions
                and any statements you include. Anyone with the link can read
                them.{" "}
                {ai
                  ? "Only an optional second review sends the original request to the server and Groq."
                  : "The app sends no client messages to a server or AI provider."}{" "}
                Only copy or export text you have permission to share.
              </p>
              <label className="row">
                <input
                  type="checkbox"
                  checked={remember}
                  disabled={!p}
                  onChange={(e) => {
                    if (!p) return;
                    if (e.target.checked) commit(saveEntry(shelf, "", p));
                    else detach(true);
                  }}
                />
                Remember this review on this device
              </label>
              <p>
                When enabled, this project is saved locally with its messages,
                estimates, client name and edits. Avoid shared devices. Turn off
                to remove this saved copy. Use Projects to search and back up
                multiple reviews.
              </p>
              <p>
                Save separate projects as review files. They include the
                original messages and are not encrypted.
              </p>
              <div className="row wrap lower">
                {p && (
                  <button className="small" onClick={saveDraft}>
                    <Download />
                    Save review file
                  </button>
                )}
                <button
                  className="small"
                  onClick={() => fileRef.current?.click()}
                >
                  Open review file
                </button>
                {p && (
                  <button className="small" onClick={() => open("Clear draft")}>
                    <Trash2 />
                    Clear review
                  </button>
                )}
              </div>
              {importError && <p role="alert">{importError}</p>}
            </>
          )}
          {modal === "Client recap" && (
            <>
              <p>
                Check this message before sending. It uses client quotes and
                open questions. Private edits and checklist notes stay out.
              </p>
              <textarea
                className="box recap"
                aria-label="Client recap text"
                value={temp}
                onChange={(e) => setTemp(e.target.value)}
              />
              <button
                className="primary compact"
                onClick={() => {
                  setModal(null);
                  copy(temp);
                }}
                disabled={!temp.trim()}
              >
                <Copy />
                Copy recap
              </button>
              <button
                className="small lower"
                disabled={!temp.trim()}
                onClick={() => print("Client recap", temp)}
              >
                <Printer />
                Print / PDF
              </button>
            </>
          )}
          {modal === "Open saved review" && incoming && (
            <>
              <p>
                Open “{incoming.title}” with {incoming.sources.length}{" "}
                message(s)? This replaces any current review. Only open your own
                files.
              </p>
              <div className="row wrap">
                {p && (
                  <button className="small" onClick={saveDraft}>
                    Save current file
                  </button>
                )}
                <button
                  className="primary compact"
                  onClick={() => {
                    if (!detach()) return;
                    reset(incoming);
                    setIncoming(null);
                  }}
                >
                  Open review
                </button>
              </div>
            </>
          )}
          {modal === "Undo merge" && undo && (
            <>
              <p>
                Restore the review from before the latest reply? Changes made
                after merging will also be undone.
              </p>
              <button className="primary compact" onClick={() => reset(undo)}>
                Undo merge
              </button>
            </>
          )}
          {(modal === "New request" || modal === "Clear draft") && (
            <>
              <p>
                {modal === "New request" && remember && !saveError
                  ? "Your saved project stays in Projects. The new review starts with autosave off."
                  : "This clears the open review and its saved copy, if any. Download a copy before continuing."}
              </p>
              <div className="lower row">
                <button className="small" onClick={() => setModal(null)}>
                  Cancel
                </button>
                {modal === "New request" && (
                  <button className="quiet" onClick={saveDraft}>
                    Save file
                  </button>
                )}
                <button
                  className="primary compact"
                  onClick={() => {
                    if (detach(modal === "Clear draft")) reset(null);
                  }}
                >
                  {modal === "Clear draft"
                    ? "Clear review"
                    : "Start new request"}
                </button>
              </div>
            </>
          )}
          {(modal === "Edit original" ||
            modal === "Add client reply" ||
            modal === "Copy text") && (
            <>
              <p>
                {modal === "Edit original"
                  ? "Re-running the review replaces your replies, edits and checklist."
                  : modal === "Copy text"
                    ? "Select the text below and copy it with your keyboard."
                    : "Paste the client’s exact wording. Check the proposed changes before adding them."}
              </p>
              {modal === "Add client reply" && (
                <button
                  className="quiet"
                  onClick={() => setModal("Import reply")}
                >
                  <Upload />
                  Import reply
                </button>
              )}
              {modal === "Add client reply" &&
                p &&
                wrongList(temp, p.sent, p.sentKey) && (
                  <p role="alert">
                    This response belongs to a different question list. Open the
                    matching review or use Add answer for each individual
                    response.
                  </p>
                )}
              {modal === "Add client reply" && replyQuestion && (
                <div className="notice">{replyQuestion}</div>
              )}
              {modal === "Add client reply" &&
                !!p?.sent.length &&
                !replyQuestion && (
                  <details>
                    <summary>Last copied questions</summary>
                    {p.sent.map((q, i) => (
                      <p key={q.id}>
                        {i + 1}. {q.text}
                      </p>
                    ))}
                  </details>
                )}
              <textarea
                className="box"
                aria-label={modal}
                value={temp}
                readOnly={modal === "Copy text"}
                maxLength={LIMIT}
                onFocus={(e) => {
                  if (modal === "Copy text") e.target.select();
                }}
                onPaste={(e) => {
                  if (
                    e.clipboardData.getData("text").length +
                      temp.length -
                      (e.currentTarget.selectionEnd -
                        e.currentTarget.selectionStart) >
                    LIMIT
                  ) {
                    e.preventDefault();
                    setImportError("Use up to 6,000 characters per reply.");
                  }
                }}
                onChange={(e) => {
                  setTemp(e.target.value);
                  setLinked({});
                  setImportError("");
                }}
              />
              {modal === "Add client reply" && importError && (
                <small role="alert">{importError}</small>
              )}
              {modal === "Add client reply" &&
                temp.trim() &&
                temp.trim().length <= 500 &&
                !pairAnswers(p!, temp).length && (
                  <label>
                    Answer to
                    <select
                      aria-label="Answer to"
                      value={linkField || ""}
                      onChange={(e) => {
                        setLinkField((e.target.value as Field) || null);
                        setTopic(undefined);
                        setReplyQuestion("");
                        setLinked({});
                      }}
                    >
                      <option value="">Detect automatically</option>
                      {labels.map((f) => (
                        <option key={f} value={f}>
                          {fields[f][0]}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              <div className="row between wrap lower swapActions">
                {modal === "Add client reply" &&
                  sample === changeExample &&
                  !linkField &&
                  p?.sources.length === 1 && (
                    <button
                      className="small"
                      onClick={() =>
                        setTemp(
                          "Just one small change. Can we replace the contact form with a complete booking system? Same budget, please.",
                        )
                      }
                    >
                      Try a swap
                    </button>
                  )}
                {modal === "Add client reply" &&
                sample &&
                !linkField &&
                p?.sources.length === 1 ? (
                  <button
                    className="quiet"
                    onClick={() => setTemp(sample.reply)}
                  >
                    Try sample reply
                  </button>
                ) : (
                  <span />
                )}
                {modal !== "Copy text" && (
                  <button
                    className="primary compact"
                    disabled={
                      !temp.trim() ||
                      !!p?.sources.includes(temp) ||
                      (modal === "Add client reply" &&
                        !!p &&
                        wrongList(temp, p.sent, p.sentKey))
                    }
                    onClick={() =>
                      modal === "Edit original"
                        ? review(temp)
                        : setModal("Review changes")
                    }
                  >
                    {modal === "Edit original"
                      ? "Review again"
                      : "Review changes"}
                  </button>
                )}
              </div>
            </>
          )}
          {modal === "Review changes" && p && (
            <>
              {!!choices.length && (
                <>
                  <p>
                    Tick the exact answers you want to link. Automatic findings
                    are shown separately below.
                  </p>
                  {choices.map((pair) => (
                    <div className="change" key={pair.number}>
                      <small>
                        {pair.number ? pair.number + ". " : ""}
                        {pair.text || fields[pair.field][1]}
                      </small>
                      <label className="row">
                        <input
                          type="checkbox"
                          checked={!!linked[pair.number]}
                          disabled={!safeToLink(pair) || p.manual.length >= 100}
                          onChange={(e) =>
                            setLinked({
                              ...linked,
                              [pair.number]: e.target.checked,
                            })
                          }
                        />
                        “{pair.quote}”
                      </label>
                      <small>
                        {!safeToLink(pair)
                          ? "Needs clarification. Check any detected details below."
                          : "Link to " + fields[pair.field][0]}
                      </small>
                    </div>
                  ))}
                </>
              )}
              {!!preview?.closed.length && (
                <div className="notice">
                  Answered · {preview.closed.join(", ")}
                </div>
              )}
              {preview && <Impact p={preview.next} items={changes} />}
              <p>New statements from this reply</p>
              {changes
                .filter((x) => x.src === p.sources.length)
                .map((x) => (
                  <div className="change" key={x.id}>
                    <b>{fields[x.field][0]}</b>{" "}
                    <mark className={x.status}>
                      {x.conflict
                        ? "Conflict"
                        : x.pending
                          ? x.swap
                            ? "Scope change · held"
                            : "New work · held"
                          : x.status}
                    </mark>
                    <p>“{x.quote}”</p>
                    {x.conflict &&
                      items
                        .filter((a) => a.group === x.group)
                        .map((a) => (
                          <small key={a.id}>Previously “{a.quote}”</small>
                        ))}
                  </div>
                ))}
              {!changes.some((x) => x.src === p.sources.length) && (
                <p>
                  No new details recognised. You can merge the message and
                  capture a quote by hand.
                </p>
              )}
              <p>
                Open decisions go from{" "}
                {
                  new Set(
                    items
                      .filter((x) => x.status !== "Confirmed")
                      .map((x) => x.group),
                  ).size
                }{" "}
                to{" "}
                {
                  new Set(
                    changes
                      .filter((x) => x.status !== "Confirmed")
                      .map((x) => x.group),
                  ).size
                }
                . New work stays off the checklist until reviewed. Unrelated
                decisions are preserved.
              </p>
              <div className="row between">
                <button
                  className="small"
                  onClick={() => setModal("Add client reply")}
                >
                  Back
                </button>
                <button className="primary compact" onClick={applyReply}>
                  Merge reply
                </button>
              </div>
            </>
          )}
          {modal === "Capture a quote" && p && (
            <>
              <p>
                Choose a source, then select words inside it. Only an exact
                match can be saved.
              </p>
              <select
                aria-label="Source"
                value={src}
                onChange={(e) => {
                  setSrc(+e.target.value);
                  setExactOffset(-1);
                  setTemp("");
                }}
              >
                {p.sources.map((s, i) => (
                  <option key={i} value={i}>
                    {sourceName(i)}
                  </option>
                ))}
              </select>
              <textarea
                className="box"
                readOnly
                aria-label="Select source words"
                value={p.sources[src]}
                onSelect={(e) => {
                  const t = e.currentTarget;
                  if (t.selectionEnd > t.selectionStart) {
                    setExactOffset(t.selectionStart);
                    setTemp(
                      t.value
                        .slice(t.selectionStart, t.selectionEnd)
                        .slice(0, 500),
                    );
                  }
                }}
              />
              <input
                className="box short"
                aria-label="Exact quote"
                value={temp}
                maxLength={500}
                onChange={(e) => setTemp(e.target.value)}
                placeholder="Exact quote"
              />
              {temp && captureIndex < 0 && (
                <small>No exact match in this source.</small>
              )}
              <select
                aria-label="Category"
                value={field}
                onChange={(e) => setField(e.target.value as Field)}
              >
                {labels.map((f) => (
                  <option key={f} value={f}>
                    {fields[f][0]}
                  </option>
                ))}
              </select>
              <label className="row">
                <input
                  type="checkbox"
                  checked={uncertain}
                  onChange={(e) => setUncertain(e.target.checked)}
                />
                Mark this wording as unclear
              </label>
              <button
                className="primary compact lower"
                disabled={
                  captureIndex < 0 || !temp.trim() || p.manual.length >= 100
                }
                onClick={() => {
                  set({
                    manual: [
                      ...p.manual,
                      {
                        src,
                        start: captureIndex,
                        quote: temp,
                        field,
                        uncertain,
                      },
                    ],
                  });
                  setFilter("All");
                  setTab("Review");
                  setModal(null);
                  setToast("Source selection reviewed.");
                }}
              >
                Save quote
              </button>
            </>
          )}
        </div>
      </dialog>
      {toast && (
        <div key={toast} role="status" className="toast">
          {toast}
        </div>
      )}
    </>
  );
}
