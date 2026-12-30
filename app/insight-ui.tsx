import { useState } from "react";
import {
  ArrowRight,
  Check,
  CircleHelp,
  Copy,
  RotateCcw,
  AlertTriangle,
  MessageSquareText,
  ArrowRightLeft,
  Plus,
  Printer,
} from "lucide-react";
import {
  sourceName,
  profiles,
  tones,
  fields,
  type Project,
  type Finding,
  type Profile,
} from "./review";
import {
  industry,
  suggestions,
  intents,
  risks,
  draftMessage,
  type Intent,
} from "./insights";
import { describe, implications } from "./changes";
import { quoteFor } from "./scope";

type Base = { p: Project; items: Finding[] };
type Settings = { p: Project; edit: (patch: Partial<Project>) => void };
export function Guide({ p, edit }: Settings) {
  const options = suggestions(p);
  return (
    <div className="guide">
      <label>
        Project type
        <select
          aria-label="Project type"
          value={p.profile}
          onChange={(e) => edit({ profile: e.target.value as Profile })}
        >
          {profiles.map((type) => (
            <option key={type} value={type}>
              {type === "Auto" ? "Auto · " + industry(p) : type}
            </option>
          ))}
        </select>
      </label>
      {options.length > 0 ? (
        <>
          <small>
            Add a topic to your questions. These suggestions come from the
            project type.
          </small>
          <div className="row wrap topicList">
            {options.map((q) => {
              const on = p.topics.includes(q.id);
              return (
                <button
                  key={q.id}
                  className="topic"
                  aria-pressed={on}
                  title={q.text}
                  onClick={() =>
                    edit({
                      topics: on
                        ? p.topics.filter((id) => id !== q.id)
                        : [...p.topics, q.id],
                      muted: { ...p.muted, [q.id]: false },
                    })
                  }
                >
                  {on ? <Check /> : <Plus />}
                  {q.topic}
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <small>
          No more suggestions for this project type. Check the answers before
          sharing.
        </small>
      )}
    </div>
  );
}
export function Impact({ items, p }: Base) {
  const list = items.filter(
    (x) => x.src === p.sources.length - 1 && (x.pending || x.conflict),
  );
  if (!list.length) return null;
  const due =
    p.versions.at(-1)?.rows.find((x) => x.field === "due") ??
    items.find((x) => x.status === "Confirmed" && x.field === "due");
  const budget =
    p.versions.at(-1)?.rows.find((x) => x.field === "budget") ??
    items.find((x) => x.status === "Confirmed" && x.field === "budget");
  return (
    <div className="impact">
      <strong className="row">
        <ArrowRightLeft />
        Scope check
      </strong>
      <small>
        Compared with{" "}
        {p.versions.length
          ? "locked v" + p.versions.length
          : "the earlier brief"}
        {p.versions.length ? " and later decisions" : ""}
      </small>
      {list.map((x) => (
        <div key={x.id} className="impactItem">
          {x.swap ? (
            <>
              <b>
                {x.swap.removal ? "Proposed removal" : "Proposed replacement"}
              </b>
              <div>
                <mark className="Unclear">{x.swap.original}</mark>
                {!x.swap.removal && (
                  <>
                    {" "}
                    → <mark className="Missing">{x.quote}</mark>
                  </>
                )}
              </div>
              <small>
                {sourceName(x.swap.originalSrc)} → {sourceName(x.src)} · “
                {x.swap.sentence}”
              </small>
            </>
          ) : (
            <b>
              {x.conflict ? "Conflict" : "Proposed addition"} · {x.quote}
            </b>
          )}
          <small>
            {x.conflict
              ? "Choose the applicable statement after clarification."
              : implications(x)}
          </small>
        </div>
      ))}
      <small>
        Recheck cost{budget ? " (" + budget.quote + ")" : ""} and delivery
        {due ? " (" + due.quote + ")" : ""}. Merging keeps proposed changes
        outside the checklist.
      </small>
    </div>
  );
}
export type Compose = { intent: Intent; ask?: string; focus?: string };
export function RiskReview({
  p,
  items,
  write,
  go,
  quote,
  show,
}: Base & {
  write: (c: Compose) => void;
  go: () => void;
  quote: () => void;
  show: (x: Finding) => void;
}) {
  const list = risks(p, items);
  const high = list.filter((f) => f.level === "High").length;
  return (
    <>
      <p>
        {industry(p)} · {high} high priority · {list.length - high} to check
      </p>
      <p className="note">
        High priority flags cover pricing, conflicting terms or unclear work.
        These are prompts for your review. Readiness measures answered fields
        separately.
      </p>
      {!list.length && (
        <div className="notice">
          <Check />
          No risks found by these checks. Still review the original messages.
        </div>
      )}
      {list.map(
        ({ title, level, quote: words, src, item, why, fix, field }, i) => {
          const question: Record<string, string> = {
            "Unlimited revisions":
              "How many revision rounds should the price cover, and how should we handle any extra rounds?",
            "Unpriced work":
              "Which work should we exchange to keep the same budget, or would you prefer a separate estimate?",
            "Payment timing":
              "Could we confirm payment milestones and when each payment is due?",
            "Schedule impact":
              "Should we revisit the delivery date if the additional work goes ahead?",
            "Ambiguous change":
              "Which item should be removed, and what should replace it?",
          };
          return (
            <section className="riskRow" key={i}>
              <div className="row">
                <span
                  className={
                    "riskBadge " + (level === "High" ? "Unclear" : "Missing")
                  }
                >
                  {level === "High" ? <AlertTriangle /> : <CircleHelp />}
                  {level}
                </span>
                <b>{title}</b>
              </div>
              {words && src !== undefined && (
                <small>
                  {sourceName(src)} · “{words}”
                </small>
              )}
              <p>
                {why} {fix}
              </p>
              <div className="row wrap">
                {item && (
                  <button className="small" onClick={() => show(item)}>
                    See source
                  </button>
                )}
                {item?.pending && !item.swap?.removal && (
                  <button className="small" onClick={quote}>
                    Price change
                  </button>
                )}
                {item?.conflict ? (
                  <button className="quiet" onClick={go}>
                    Compare quotes <ArrowRight />
                  </button>
                ) : (
                  <button
                    className="quiet"
                    onClick={() =>
                      write({
                        intent:
                          item?.pending && !item.swap?.removal
                            ? "Quote extra work"
                            : "Clarify scope",
                        ask: item?.swap?.removal
                          ? "Can you confirm that we should " +
                            describe(item) +
                            "?"
                          : question[title] || (field ? fields[field][1] : ""),
                        focus: item?.id,
                      })
                    }
                  >
                    <MessageSquareText />
                    Draft message
                  </button>
                )}
              </div>
            </section>
          );
        },
      )}
    </>
  );
}
export function Writer({
  p,
  items,
  initial,
  copy,
  print,
  quote,
}: Base & {
  initial: Compose;
  copy: (text: string) => void;
  print: (s: string) => void;
  quote: () => void;
}) {
  const [intent, choose] = useState(initial.intent),
    [tone, changeTone] = useState(p.tone),
    [date, suggest] = useState(""),
    [focus, select] = useState(initial.focus || "");
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState("");
  const key = [intent, tone, focus, date].join("/");
  const pending = items.filter((x) => x.pending && !x.swap?.removal);
  const priced = quoteFor(
    p,
    items.filter((x) => !focus || x.id === focus),
  );
  const generated = draftMessage(
    p,
    items,
    intent,
    tone,
    date,
    initial.ask,
    focus,
  );
  const body = edits[key] ?? generated;
  return (
    <>
      <p className="note">
        A draft based on this review. Check the wording before you copy it.
        Nothing is sent automatically.
      </p>
      <div className="writeFields">
        <label>
          Message goal
          <select
            value={intent}
            onChange={(e) => choose(e.target.value as Intent)}
          >
            {intents.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        {pending.length > 0 &&
          [
            "Quote extra work",
            "Decline unpaid work",
            "Negotiate deadline",
          ].includes(intent) && (
            <label>
              Change
              <select value={focus} onChange={(e) => select(e.target.value)}>
                <option value="">All proposed additions</option>
                {pending.map((x) => (
                  <option key={x.id} value={x.id}>
                    {describe(x)}
                  </option>
                ))}
              </select>
            </label>
          )}
        {intent === "Negotiate deadline" && (
          <label>
            Suggested date (optional)
            <input
              className="box"
              maxLength={80}
              value={date}
              onChange={(e) => suggest(e.target.value)}
              placeholder="e.g. 18 June"
            />
          </label>
        )}
      </div>
      {intent === "Quote extra work" && pending.length > 0 && (
        <div className="row between wrap">
          <small>
            {priced.valid
              ? "Includes only priced items."
              : "No price added. Enter your own hours and rate to include a price."}
          </small>
          <button className="small" onClick={quote}>
            Edit estimate
          </button>
        </div>
      )}
      <div className="tones" data-tone={tone}>
        {tones.map((t) => (
          <button
            key={t}
            aria-pressed={tone === t}
            onClick={() => changeTone(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <textarea
        className="box writer"
        aria-label="Message draft"
        value={body}
        onChange={(e) => setEdits({ ...edits, [key]: e.target.value })}
      />
      <div className="row between wrap">
        <button
          className="quiet"
          disabled={body === generated}
          onClick={() => setEdits({ ...edits, [key]: generated })}
        >
          <RotateCcw />
          Reset draft
        </button>
        <button
          className="small"
          disabled={!body.trim()}
          onClick={() => print(body)}
        >
          <Printer />
          Print / PDF
        </button>
        <button
          className="primary compact"
          disabled={!body.trim()}
          onClick={async () => {
            await copy(body);
            setCopied(body);
          }}
        >
          <Copy />
          {copied === body && body ? "Copied" : "Copy message"}
        </button>
      </div>
      <small className="lower">
        Draft edits stay in this window until you close it. Copy anything you
        want to keep.
      </small>
    </>
  );
}
