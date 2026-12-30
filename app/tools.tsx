import { useState } from "react";
import {
  LockKeyhole,
  AlertTriangle,
  MessagesSquare,
  Check,
  CircleHelp,
  ClipboardCopy,
  Printer,
  Calculator,
  ArrowRight,
  SlidersHorizontal,
} from "lucide-react";
import {
  labelFor,
  sourceName,
  type Project,
  type Finding,
  task,
} from "./review";
import {
  coverage,
  lockScope,
  compareScope,
  money,
  quoteFor,
  snapshotText,
} from "./scope";

export type Panel = "Project readiness" | "Scope Lock" | "Quote separately";
type Props = {
  p: Project;
  items: Finding[];
  edit: (v: Partial<Project>) => void;
  show: (name: Panel) => void;
};
export function ScopeStrip({
  p,
  items,
  show,
  riskCount,
  urgent,
  risk,
  write,
}: Omit<Props, "edit"> & {
  riskCount: number;
  urgent: boolean;
  risk: () => void;
  write: () => void;
}) {
  const c = coverage(p);
  const count = items.filter((x) => x.pending && !x.swap?.removal).length;
  return (
    <div className="scopeStrip">
      <button className="meter" onClick={() => show("Project readiness")}>
        <span>
          <strong>{c.percent}%</strong> ready
        </span>
        <span className="meterDots" aria-hidden>
          {c.rows.map((r) => (
            <i key={r.field} className={r.done ? "done" : ""} />
          ))}
        </span>
        <span className="meterText">
          {c.answered} of {c.rows.length} decisions
        </span>
        <CircleHelp />
      </button>
      <div className="row wrap scopeActions">
        <button className="small riskButton" onClick={risk}>
          <AlertTriangle />
          Risks{" "}
          <span className={urgent ? "Unclear" : "Missing"}>{riskCount}</span>
        </button>
        <button className="small" onClick={write}>
          <MessagesSquare />
          Draft reply
        </button>
        {count > 0 && (
          <button
            className="estimateButton"
            onClick={() => show("Quote separately")}
          >
            <Calculator />
            Quote separately
          </button>
        )}
        <button className="lockButton" onClick={() => show("Scope Lock")}>
          <LockKeyhole
            key={p.versions.length}
            className={p.versions.length ? "locked" : undefined}
          />
          {p.versions.length ? "Scope v" + p.versions.length : "Lock scope"}
        </button>
      </div>
    </div>
  );
}
export function Readiness({
  p,
  edit,
  go,
}: {
  p: Project;
  edit: Props["edit"];
  go: () => void;
}) {
  const c = coverage(p);
  const [custom, toggle] = useState(false);
  return (
    <>
      <div className="scoreTop">
        <strong>{c.percent}%</strong>
        <span>
          {c.answered} of {c.rows.length} key decisions have clear answers.
        </span>
      </div>
      <p className="note">
        This measures how complete the brief is. Check any extra requests,
        exclusions or conflicts before you quote.
      </p>
      {c.rows.map((r) => (
        <div key={r.field} className="scoreLine">
          <span className={r.done ? "tick" : "ask"}>
            {r.done ? <Check /> : <CircleHelp />}
          </span>
          <strong>{r.label}</strong>
          {custom ? (
            <select
              aria-label={r.label + " weight"}
              value={r.weight}
              onChange={(e) =>
                edit({
                  weights: { ...p.weights, [r.field]: Number(e.target.value) },
                })
              }
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}×
                </option>
              ))}
            </select>
          ) : (
            <span>
              {r.done ? "Answered" : "Open"}
              {r.weight !== 1 ? " · " + r.weight + "×" : ""}
            </span>
          )}
        </div>
      ))}
      <p className="note">
        Score = answered points divided by total points. Each decision starts at
        one point. Your edits don’t count as client answers.
      </p>
      <div className="row between wrap">
        <button className="quiet" onClick={() => toggle(!custom)}>
          <SlidersHorizontal />
          {custom ? "Done" : "Adjust weights"}
        </button>
        {custom ? (
          <button className="small" onClick={() => edit({ weights: {} })}>
            Reset weights
          </button>
        ) : (
          <button className="primary compact" onClick={go}>
            View questions <ArrowRight />
          </button>
        )}
      </div>
    </>
  );
}
export function History({
  p,
  items,
  show,
  lock,
  save,
  print,
  reply,
  review,
}: Omit<Props, "edit"> & {
  lock: (v: Project) => void;
  save: () => void;
  print: (title: string, body: string) => void;
  reply: () => void;
  review: () => void;
}) {
  const [chosen, choose] = useState(p.versions.length - 1);
  const index = Math.max(0, chosen),
    base = p.versions[index];
  const delta = compareScope(p, items, index);
  const next = lockScope(p, items);
  const statements = items.filter((x) => x.status === "Confirmed");
  const [check, confirm] = useState(false);
  const group = (label: string, rows: Project["versions"][number]["rows"]) =>
    rows.length ? (
      <div>
        <h3>{label}</h3>
        {rows.map((x) => (
          <div key={x.id} className="versionRow">
            <span>
              {labelFor(x)} · {sourceName(x.src)}
            </span>
            “{x.quote}”
          </div>
        ))}
      </div>
    ) : null;
  return (
    <>
      {base ? (
        <>
          <div className="versionNav">
            <select
              aria-label="Compare version"
              value={index}
              onChange={(e) => {
                choose(Number(e.target.value));
                confirm(false);
              }}
            >
              {p.versions.map((v, i) => (
                <option key={i} value={i}>
                  Version {i + 1} · {new Date(v.saved).toLocaleDateString()} ·{" "}
                  {v.rows.length} statements
                </option>
              ))}
            </select>
            <button className="small" onClick={save}>
              Save review
            </button>
          </div>
          <button
            className="quiet"
            onClick={() =>
              print("Project scope · v" + (index + 1), snapshotText(p, index))
            }
          >
            <Printer />
            Print v{index + 1} / PDF
          </button>
          <details>
            <summary>View locked statements</summary>
            {group("Version " + (index + 1), base.rows)}
          </details>
          <p>
            Compared with v{index + 1}, your current draft has{" "}
            <b>{delta.added.length} added</b>,{" "}
            <b>{delta.removed.length} removed or reopened</b> and{" "}
            <b>{delta.pending.length} awaiting a decision</b>.
          </p>
          {group("Added to the draft", delta.added)}
          {group("Removed or reopened", delta.removed)}
          {group("New work awaiting review", delta.pending)}
          {delta.conflicts.length > 0 && (
            <p>
              Check conflicting client statements before creating a new version.
            </p>
          )}
          <div className="row wrap lower">
            {delta.pending.some((x) => !x.swap?.removal) && (
              <button
                className="estimateButton"
                onClick={() => show("Quote separately")}
              >
                Quote separately
              </button>
            )}
            {delta.pending.length + delta.conflicts.length > 0 ? (
              <button className="small" onClick={review}>
                Review changes
              </button>
            ) : (
              <button
                className="small"
                onClick={reply}
                disabled={p.sources.length >= 12}
              >
                Add client reply
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          <p>
            Keep a dated copy of the client statements you’ve checked. Later
            work stays off the checklist until you choose to include it.
          </p>
          {group("Statements to lock", statements)}
        </>
      )}
      {next && index === Math.max(0, p.versions.length - 1) ? (
        <>
          <p className="note">
            This saves only confirmed quotes, including exclusions. Open
            decisions and personal edits stay outside the lock. It records your
            review, not a client signature.
          </p>
          <label className="consent">
            <input
              type="checkbox"
              checked={check}
              onChange={(e) => confirm(e.target.checked)}
            />
            I’ve checked these statements against the client’s messages.
          </label>
          <button
            className="primary compact lower"
            disabled={!check}
            onClick={() => lock(next)}
          >
            <LockKeyhole />
            Lock version {next.versions.length}
          </button>
        </>
      ) : (
        <p className="note">
          {p.versions.length >= 12
            ? "Version limit reached. Save a copy before starting a new review."
            : !items.some(task)
              ? "Confirm a deliverable first."
              : delta.conflicts.length + delta.pending.length
                ? "Review open changes before locking."
                : index < p.versions.length - 1
                  ? "Select the latest version to lock a revision."
                  : statements.length > 300
                    ? "Limit the review to 300 confirmed statements."
                    : "The latest version matches your confirmed statements."}
        </p>
      )}
      <p className="note">
        Save the review file or enable local storage to keep versions after
        leaving this page.
      </p>
    </>
  );
}
export function Estimate({
  p,
  items,
  edit,
  print,
}: Props & { print: (s: string) => void }) {
  const [msg, update] = useState("");
  const q = quoteFor(p, items);
  const amount = (s: string, apply: (v: string) => void) => {
    if (/^\d{0,7}(?:\.\d{0,2})?$/.test(s)) {
      apply(s);
      update("");
    }
  };
  return (
    <>
      <p>
        Enter your own hourly rate and hours. Leave a row blank to exclude it.
        These items stay outside the checklist.
      </p>
      <div className="ratePair">
        <label>
          Currency
          <select
            value={p.currency}
            onChange={(e) => {
              edit({ currency: e.target.value as Project["currency"] });
              update("");
            }}
          >
            {["INR", "USD", "EUR", "GBP", "AUD", "CAD"].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Hourly rate
          <input
            inputMode="decimal"
            placeholder="e.g. 500"
            value={p.rate}
            onChange={(e) => amount(e.target.value, (rate) => edit({ rate }))}
          />
        </label>
      </div>
      {items
        .filter((x) => x.pending && !x.swap?.removal)
        .map((x) => (
          <label key={x.id} className="hours">
            <span>
              “{x.quote}”
              <small>
                {sourceName(x.src)}
                {q.valid && q.rows.find((r) => r.id === x.id)
                  ? " · " +
                    money(
                      q.rows.find((r) => r.id === x.id)!.cents / 100,
                      p.currency,
                    )
                  : ""}
              </small>
            </span>
            <input
              aria-label={"Hours for " + x.quote}
              placeholder="Hours"
              inputMode="decimal"
              value={p.hours[x.id] || ""}
              onChange={(e) =>
                amount(e.target.value, (h) =>
                  edit({ hours: { ...p.hours, [x.id]: h } }),
                )
              }
            />
          </label>
        ))}
      {q.valid ? (
        <>
          <div className="quoteTotal">
            <span>{q.hours} hours extra</span>
            <strong>{money(q.total, p.currency)}</strong>
          </div>
          <p className="note">
            Proposed addition only. Your original budget is unchanged.
          </p>
          <div className="quoteCopy">{q.message}</div>
          <div className="row wrap lower">
            <button
              className="primary compact"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(q.message);
                  update("Copied");
                } catch {
                  update("Select the text above to copy it.");
                }
              }}
            >
              <ClipboardCopy />
              Copy estimate
            </button>
            <button className="small" onClick={() => print(q.message)}>
              <Printer />
              Print / PDF
            </button>
            <small role="status">{msg}</small>
          </div>
        </>
      ) : (
        <p role="status">
          Use a rate above zero up to 1,000,000 and up to 10,000 hours per line.
          Each priced line must total at least 0.01.
        </p>
      )}
    </>
  );
}
export function PrintSheet({ body, title }: { body: string; title: string }) {
  return (
    <section className="print paperPrint">
      <div className="imprint">
        BriefReady ·{" "}
        {new Date().toLocaleDateString("en-GB", {
          year: "numeric",
          month: "short",
          day: "numeric",
        })}
      </div>
      <h1>{title}</h1>
      {body.split("\n").map((s, i) =>
        !s || (!i && s === title) ? null : /^[A-Z ]+$/.test(s) &&
          s.length > 4 ? (
          <h2 key={i}>{s}</h2>
        ) : (
          <p key={i}>
            {s
              .replace(/^- \[ \]/, "□")
              .replace(/^- \[x\]/, "✓")
              .replace(/^- /, "• ")}
          </p>
        ),
      )}
    </section>
  );
}
