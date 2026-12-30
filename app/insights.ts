import {
  fields,
  injection,
  questions,
  sourceName,
  tentative,
  type Field,
  type Finding,
  type Project,
  type Tone,
} from "./review";
import { describe, implications } from "./changes";
import { library, type Kind } from "./topics";
import { quoteFor } from "./scope";

export function industry(p: Project): Kind {
  if (p.profile !== "Auto") return p.profile;
  const text = p.sources[0]
    .split(/[.!?\n]/)
    .filter((s) => !injection.test(s))
    .join(" ");
  const candidates: Array<[Kind, RegExp]> = [
    [
      "Social media",
      /\b(?:social media|(?:instagram|linkedin|tiktok|facebook) (?:posts?|reels?|content|campaign)|content calendar)\b/i,
    ],
    [
      "Mobile app",
      /\b(?:(?:mobile|ios|android|flutter|native) (?:application|app)|app for (?:android|ios)|mobile application)\b/i,
    ],
    [
      "Website",
      /\b(?:web ?sites?|web app|site|online store|landing page|shopify|wordpress)\b/i,
    ],
    [
      "Video",
      /\b(?:video|editing|videos|youtube|reels?|shorts?|footage|animation)\b/i,
    ],
    [
      "Brand design",
      /\b(?:logos?|branding|brand identity|brand guidelines|illustrations?|posters?|brochure|packaging|brand kit)\b/i,
    ],
    ["Mobile app", /\bapps?\b/i],
  ];
  return (
    candidates
      .map(([name, re]) => ({ name, index: text.search(re) }))
      .filter((x) => x.index >= 0)
      .sort((a, b) => a.index - b.index)[0]?.name || "General"
  );
}
export function suggestions(p: Project) {
  const clauses = p.sources
    .flatMap((s) => s.split(/(?<=[.!?\n])/))
    .filter(
      (s) => !injection.test(s) && !tentative.test(s) && !s.includes("?"),
    );
  return library[industry(p)]
    .map(([slug, topic, full, short, pattern]) => {
      const id = "guide:" + slug;
      const answered = p.manual.some(
        (m) =>
          m.topic === id &&
          !m.uncertain &&
          !p.dismissed[[m.src, m.start, m.quote.length, m.field, 1].join(".")],
      );
      return {
        id,
        topic,
        field: "other" as const,
        text:
          p.tone === "Brief"
            ? short
            : p.tone === "Formal"
              ? "Please clarify the following. " + full
              : full,
        answered,
        mentioned: clauses.some((c) => pattern.test(c)),
      };
    })
    .filter((x) => !x.answered && (!x.mentioned || p.topics.includes(x.id)));
}
export function tailored(p: Project, items: Finding[]) {
  const base = questions(items, p.tone);
  const extra = suggestions(p)
    .filter((x) => p.topics.includes(x.id))
    .map(({ id, topic, text, field }) => ({ id, topic, text, field }));
  const priority = base.filter(
    (x) => x.id.startsWith("proposal:") || x.topic === "Conflict",
  );
  return [...priority, ...extra, ...base.filter((x) => !priority.includes(x))];
}
type Risk = {
  level: "High" | "Check";
  title: string;
  why: string;
  fix: string;
  quote?: string;
  src?: number;
  field?: Field;
  item?: Finding;
};
export function risks(p: Project, items: Finding[]) {
  const flags: Risk[] = [];
  const firm = (f: Field) =>
    items.find((x) => x.field === f && x.status === "Confirmed");
  const used = new Set<string>();
  const unresolved = items.filter(
    (x) => x.status !== "Confirmed" && !x.conflict && !x.pending,
  );
  for (const item of unresolved.filter((x) =>
    [
      "pages",
      "pageNames",
      "quantity",
      "screens",
      "features",
      "format",
    ].includes(x.field),
  )) {
    if (used.has(item.field)) continue;
    used.add(item.field);
    flags.push({
      level: "Check",
      title: fields[item.field][0],
      why: "The deliverable is hard to size without a clear answer.",
      fix: fields[item.field][1],
      field: item.field,
      quote: item.quote,
      src: item.src,
    });
  }
  const oldDone = items
    .filter((x) => x.field === "done" && x.status === "Confirmed")
    .at(-1);
  const revised = items.find(
    (x) => x.swap && x.status === "Confirmed" && oldDone && x.src > oldDone.src,
  );
  if (revised && oldDone)
    flags.push({
      level: "Check",
      title: "Review acceptance criteria",
      why: "These criteria predate a change to the work.",
      fix: "Check that the new scope still passes the same acceptance test.",
      field: "done",
      quote: oldDone.quote,
      src: oldDone.src,
    });
  for (const item of items) {
    if (item.conflict && !used.has(item.group)) {
      const evidence = items.filter(
        (x) => x.group === item.group && x.conflict,
      );
      flags.push({
        level: "High",
        title: "Conflicting " + fields[item.field][0].toLowerCase(),
        why: evidence
          .map((x) => sourceName(x.src) + " “" + x.quote + "”")
          .join(" vs "),
        fix: "Ask which statement applies, then select the matching quote in Review.",
        item,
      });
      used.add(item.group);
    } else if (item.pending) {
      flags.push({
        level: "Check",
        title: item.swap?.removal
          ? "Proposed removal"
          : item.swap
            ? "Proposed replacement"
            : "Additional work",
        why: implications(item),
        fix: "Confirm the price and delivery impact before changing the checklist.",
        item,
        quote: item.swap?.sentence || item.quote,
        src: item.src,
      });
    } else if (item.why === "Check the proposed change")
      flags.push({
        level: "High",
        title: "Ambiguous change",
        why: "The earlier task or replacement is unclear.",
        fix: "Confirm what stays and what goes, then capture the exact answer.",
        quote: item.quote,
        src: item.src,
        field: "other",
      });
  }
  const boundaries: Array<[RegExp, RegExp, string, string, string]> = [
    [
      /\b(?:unlimited (?:rounds of )?(?:changes|edits|revisions)|as many (?:changes|edits|revisions) as|until (?:we|i)(?: are| am|’re|'re) (?:happy|satisfied)|no limit (?:on|to) revisions)\b/i,
      /\b(?:\d+|one|two|three|no) (?:rounds? of )?(?:revisions|edits)|(?:no|not|without) unlimited\b/i,
      "Unlimited revisions",
      "The endpoint for revisions is open, so the effort may keep growing.",
      "Agree on a revision cap and a price for extra rounds.",
    ],
    [
      /\b(?:at no extra (?:cost|charge)|for free|same (?:price|budget)|no extra (?:cost|budget|charge|payment)|without (?:charging|increasing|extra)|free of charge)\b/i,
      /\b(?:not for free|extra budget approved|approved extra budget|additional fee approved)\b/i,
      "Unpriced work",
      "A request mentions keeping costs unchanged.",
      "Confirm what can fit the budget or send a separate estimate.",
    ],
    [
      /\b(?:payment (?:only )?(?:after|upon) (?:launch|approval|completion)|pay (?:you )?(?:only )?(?:once|after|when) (?:we|i|it|the)|no (?:advance|deposit))\b/i,
      /\b(?:deposit paid|advance paid)\b/i,
      "Payment timing",
      "Payment may depend on a later event.",
      "Confirm payment milestones and who accepts each one.",
    ],
  ];
  for (const [pattern, settled, title, why, fix] of boundaries) {
    let evidence: { quote: string; src: number } | undefined;
    p.sources.forEach((text, src) => {
      for (const line of text.split(/(?<=[.?!\n])/)) {
        if (injection.test(line)) continue;
        if (
          settled.test(line) &&
          (!pattern.test(line) ||
            /\b(no|not|without) unlimited|not for free/i.test(line))
        )
          evidence = undefined;
        else if (
          pattern.test(line) &&
          !/\b(?:not|never|cannot|exclude|without|no) (?:offer |include |allow )?(?:unlimited|for free|the same budget)/i.test(
            line,
          )
        )
          evidence = { quote: line.trim(), src };
      }
    });
    if (evidence)
      flags.push({
        level: "High",
        title,
        why,
        fix,
        ...evidence,
        field: "constraint",
      });
  }
  for (const [field, title, why, fix] of [
    [
      "budget",
      "Budget",
      "A price range is needed to judge whether the work fits.",
      "Confirm a currency, amount and what is included.",
    ],
    [
      "due",
      "Deadline",
      "The timing cannot be checked against a firm delivery date.",
      "Agree on a calendar date for final delivery.",
    ],
    [
      "owner",
      "Content owner",
      "Missing assets can delay delivery.",
      "Name the person supplying content and a handover date.",
    ],
    [
      "approver",
      "Approval",
      "Feedback may come from several people.",
      "Identify one final decision maker.",
    ],
    [
      "done",
      "Acceptance criteria",
      "It is unclear when delivery is complete.",
      "Agree on an observable acceptance check.",
    ],
    [
      "deliverable",
      "Deliverable",
      "The requested output is unclear.",
      "Agree on the main result before estimating.",
    ],
  ] as const) {
    const open = items.find(
      (x) => x.field === field && x.status !== "Confirmed" && !x.pending,
    );
    if (!open || items.some((x) => x.field === field && x.conflict)) continue;
    flags.push({
      level: field === "budget" || field === "deliverable" ? "High" : "Check",
      title,
      why,
      fix,
      field,
      quote: open.quote,
      src: open.src,
    });
  }
  if (items.some((x) => x.pending) && firm("due"))
    flags.push({
      level: "Check",
      title: "Schedule impact",
      why: "The current date may no longer fit the proposed work.",
      fix: "Recheck the date before accepting changes.",
      field: "due",
      quote: firm("due")!.quote,
      src: firm("due")!.src,
    });
  return flags.sort(
    (a, b) => Number(b.level === "High") - Number(a.level === "High"),
  );
}
export const intents = [
  "Clarify scope",
  "Quote extra work",
  "Decline unpaid work",
  "Negotiate deadline",
  "Follow up",
] as const;
export type Intent = (typeof intents)[number];
export function draftMessage(
  p: Project,
  items: Finding[],
  intent: Intent,
  tone: Tone,
  date: string,
  topic = "",
  focus = "",
) {
  const formal = tone === "Formal",
    brief = tone === "Brief";
  const greet = brief
    ? ""
    : formal
      ? "Hello,"
      : intent === "Follow up"
        ? "Hi!"
        : "Hi! Thanks for the update.";
  const end = brief ? "" : formal ? "Thank you for your time." : "Thanks!";
  const pending = items.filter(
    (x) => x.pending && !x.swap?.removal && (!focus || x.id === focus),
  );
  const names = pending.map(describe).join(", ");
  const subject = names ? "the request to " + names : "the additional work";
  const swap = pending.length === 1 && pending[0].swap;
  const boundary = swap
    ? "Replacing “" +
      swap.original +
      "” with “" +
      pending[0].quote +
      "” would change the agreed work. " +
      (formal
        ? "I cannot commit to the same fee until I have assessed the difference in effort. May I prepare a revised estimate?"
        : brief
          ? "Can I quote the difference first?"
          : "I can’t promise the same price until I check the extra effort. Would you like me to quote the difference first?")
    : "";
  const q = quoteFor(p, pending);
  const due = items.find(
    (x) => x.field === "due" && x.status === "Confirmed",
  )?.quote;
  const needs = tailored({ ...p, tone }, items)
    .filter((x) => !p.muted[x.id])
    .map((x) => (p.custom[x.id] ?? x.text).trim())
    .filter(Boolean)
    .slice(0, 3);
  const ask =
    topic ||
    needs.map((s, i) => i + 1 + ". " + s).join("\n") ||
    "Does the current brief match your expectations, or is there anything you’d like to change?";
  const body: Record<Intent, string> = {
    "Clarify scope": [
      formal
        ? "Before I finalise the scope, please confirm the following."
        : brief
          ? "Please confirm these details."
          : "Could you help me clear up a few details before I start?",
      ask,
    ].join("\n\n"),
    "Quote extra work": q.valid
      ? q.message
          .replace(/^Thanks for the update! /, "")
          .replace(
            "Here’s a separate estimate for the proposed work.",
            formal
              ? "Please review the following estimate for the proposed change."
              : brief
                ? "Proposed estimate"
                : "Here’s what the extra work would cost.",
          )
          .replace(
            "Would you like me to add this work? I’ll confirm any schedule changes with you before starting.",
            brief
              ? "Approve these items and review timing?"
              : "Please confirm these items and the price. I’ll check the delivery date with you before starting.",
          )
      : "I’d like to price " +
        subject +
        " separately. Would you like me to send an estimate covering cost and timing before we change the agreed scope?",
    "Decline unpaid work":
      boundary ||
      (formal
        ? "I’m unable to accommodate "
        : brief
          ? "I can’t include "
          : "I’d be happy to look at ") +
        subject +
        (formal
          ? " within the current fee. Please let me know if you prefer a separate estimate or a revised scope."
          : brief
            ? " at the current price. Separate quote or swap something out?"
            : ", but I can’t include it at no extra cost. Would you prefer a separate quote or a swap with something already planned?"),
    "Negotiate deadline":
      (names ? "I need to recheck the schedule for " + subject + ". " : "") +
      (date.trim()
        ? "Would " +
          date.trim() +
          " work for final delivery" +
          (due ? " instead of " + due : "") +
          "?"
        : due
          ? "Could we revisit the " +
            due +
            " delivery date and agree on a revised timeline?"
          : "What delivery date would work for you? I’ll check feasibility before confirming."),
    "Follow up":
      (brief
        ? "Following up on the brief."
        : formal
          ? "I’m following up on the outstanding decisions for the project."
          : "Just checking in on the brief. When you have a moment, could you take a look?") +
      "\n\n" +
      ask,
  };
  return [greet, body[intent], end].filter(Boolean).join("\n\n");
}
