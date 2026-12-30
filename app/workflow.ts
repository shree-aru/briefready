import { tailored } from "./insights";
import {
  analyze,
  fields,
  schema,
  task,
  tentative,
  injection,
  type Project,
  type Finding,
  type Field,
} from "./review";
import { calendarKey } from "./values";
export function questionSet(p: Project, items: Finding[], more = false) {
  const all = tailored(p, items);
  const visible = more ? all : all.slice(0, 7);
  const selected = visible
    .filter((q) => !p.muted[q.id] && (p.custom[q.id] ?? q.text).trim())
    .map((q) => ({
      id: q.id,
      text: (p.custom[q.id] ?? q.text).trim(),
      field: q.field,
    }));
  const greeting =
    p.tone === "Friendly"
      ? "Hi! A few quick questions before I put the brief together."
      : p.tone === "Formal"
        ? "Before preparing the project brief, I would appreciate clarification on the following points."
        : "";
  const numbered = selected.map((q, i) => i + 1 + ". " + q.text).join("\n");
  const instruction =
    selected.length > 1
      ? p.tone === "Formal"
        ? "Please reply by number, with one answer per line."
        : p.tone === "Friendly"
          ? "You can reply by number, one answer per line."
          : "Reply by number."
      : "";
  return {
    all,
    visible,
    selected,
    greeting,
    instruction,
    numbered,
    outgoing: [greeting, numbered, instruction].filter(Boolean).join("\n\n"),
  };
}
export type Pair = {
  text: string;
  quote: string;
  start: number;
  field: Field;
  number: number;
  topic?: string;
};
export function pairAnswers(p: Project, reply: string): Pair[] {
  const pairs: Pair[] = [];
  for (const match of reply.matchAll(
    /^[ \t]*(?:[AaQq]\s*)?(\d{1,2})[.):\-][ \t]+([^\r\n]+)/gm,
  )) {
    const number = Number(match[1]),
      sent = p.sent[number - 1];
    if (!sent) continue;
    const quote = match[2].trim();
    if (!quote || injection.test(quote) || quote.length > 500) continue;
    pairs.push({
      number,
      field: sent.field,
      ...(sent.id.startsWith("guide:") ? { topic: sent.id } : {}),
      text: sent.text,
      quote,
      start: match.index! + match[0].length - match[2].trimStart().length,
    });
  }
  return pairs.filter(
    (pair) => pairs.filter((q) => q.number === pair.number).length === 1,
  );
}
export function safeToLink(pair: Pair) {
  const s = pair.quote;
  if (
    tentative.test(s) ||
    injection.test(s) ||
    /\?|^(yes|no|ok|fine|none|same|n\/a|tbc|asap|later|unknown|unsure|not sure|not decided|to be confirmed|depends|no idea|idk|as discussed|soon)[.! ]*$/i.test(
      s,
    ) ||
    /\b(undecided|tbd|not final|not decided|no budget|no deadline|not yet|we'll see)\b/i.test(
      s,
    )
  )
    return false;
  if (pair.field === "due" && !calendarKey(s.replace(/[.]$/, ""))) return false;
  if (
    pair.field === "budget" &&
    (!/\d/.test(s) ||
      /\b(per|deposit|advance|extra|hourly|monthly|instalment|from)\b/i.test(s))
  )
    return false;
  if (
    ["features", "deliverable", "pages", "screens", "format"].includes(
      pair.field,
    ) &&
    /\b(no|never|without|not|exclude|skip|don['’]t|remove)\b/i.test(s)
  )
    return false;
  return true;
}
export function previewReply(p: Project, reply: string, links: Pair[] = []) {
  const before = analyze(p).items;
  const src = p.sources.length;
  const next: Project = {
    ...p,
    sources: [...p.sources, reply],
    picks: { ...p.picks },
    pending: { ...p.pending },
    manual: [...p.manual],
  };
  for (const link of links) {
    if (
      !safeToLink(link) ||
      next.manual.length >= 100 ||
      reply.slice(link.start, link.start + link.quote.length) !== link.quote
    )
      continue;
    next.manual.push({
      src,
      start: link.start,
      quote: link.quote,
      field: link.field,
      uncertain: false,
      topic: link.topic,
    });
  }
  const evidence = analyze({ ...next, picks: {} }).items;
  for (const x of evidence.filter((x) => x.src === src && x.conflict))
    delete next.picks[x.group];
  const added = analyze(next).items.filter((x) => x.src === src);
  for (const x of added) {
    if (!task(x)) continue;
    const hasScope = before.some(
      (y) => y.status === "Confirmed" && y.field === x.field,
    );
    // Qualifiers belong to this clause, not to all answers in the same message.
    const lead =
      reply
        .slice(0, x.start)
        .split(/[.!\n;?]/)
        .at(-1) || "";
    const isExtra =
      /\b(?:also|in addition|extra|another|as well|on top|one more|while you.re at it)\b/i.test(
        lead + x.quote,
      );
    if (
      (hasScope || isExtra) &&
      !before.some(
        (o) => o.group === x.group && o.status === "Unclear" && o.quote,
      )
    )
      next.pending[x.id] = true;
  }
  const items = analyze(next).items;
  const old = tailored(p, before),
    fresh = tailored(next, items);
  const same = (id: string) =>
    fresh.some(
      (q) => q.id === id && old.some((a) => a.id === id && a.text === q.text),
    );
  next.custom = Object.fromEntries(
    Object.entries(p.custom).filter(([id]) => same(id)),
  );
  next.muted = Object.fromEntries(
    Object.entries(p.muted).filter(([id]) => same(id)),
  );
  const closed = old
    .filter(
      (q) =>
        !fresh.some((a) => a.id === q.id) &&
        !items.some((x) => x.field === q.field && x.status !== "Confirmed"),
    )
    .map((q) => q.topic);
  return { next, items, closed };
}
export function recap(p: Project, items: Finding[]) {
  const firm = items.filter((x) => x.status === "Confirmed");
  const exclusion = firm.filter((x) => x.field === "excluded");
  const pending = items.filter((x) => x.pending);
  const open = tailored(
    p,
    items.filter((x) => !x.pending),
  );
  const group = (title: string, lines: string[]) =>
    lines.length
      ? [title, ...Array.from(new Set(lines)).map((x) => "• " + x)].join("\n")
      : "";
  const core = firm
    .filter((x) => x.field !== "excluded")
    .map((x) => fields[x.field][0] + " — " + x.quote);
  return [
    "Hi! Here’s my understanding of your request.",
    group("What you requested", core),
    group(
      "Outside the current scope",
      exclusion.map((x) => x.quote),
    ),
    group(
      "New requests to discuss before I include them",
      pending.map((x) => x.swap?.sentence || x.quote),
    ),
    group(
      "Still to confirm",
      open.map((x) => x.text),
    ),
    "Please confirm this summary or point out anything I’ve misunderstood.",
  ]
    .filter(Boolean)
    .join("\n\n");
}
export function readDraft(data: string) {
  const raw = JSON.parse(data);
  if (![2, 3, 4].includes(raw?.version) || raw?.app !== "BriefReady")
    throw Error();
  const p = schema.parse(raw.review);
  for (const m of p.manual)
    if (p.sources[m.src]?.slice(m.start, m.start + m.quote.length) !== m.quote)
      throw Error();
  for (const v of p.versions) {
    if (v.messages > p.sources.length) throw Error();
    for (const r of v.rows)
      if (
        r.src >= v.messages ||
        p.sources[r.src]?.slice(r.start, r.start + r.quote.length) !== r.quote
      )
        throw Error();
  }
  return p;
}
