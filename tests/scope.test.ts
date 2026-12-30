import { snapshotText } from "../app/scope";
import { it, expect } from "vitest";
import {
  analyze,
  changeExample,
  task,
  start,
  schema,
  verified,
} from "../app/review";
import { coverage, lockScope, quoteFor, compareScope } from "../app/scope";
import { packet, encode, decode, replyFrom, wrongList } from "../app/sharing";
import {
  questionSet,
  previewReply,
  pairAnswers,
  readDraft,
  recap,
} from "../app/workflow";
const p = start(changeExample.text);
const locked = lockScope(p)!;
const changed = previewReply(locked, changeExample.reply);
const sample = start("Build a modern website quickly");
it("explains the readiness score", () => {
  expect(coverage(sample).answered).toEqual(1);
  expect(coverage(sample).percent).toEqual(13);
  expect(coverage({ ...sample, weights: { budget: 3 } }).percent).toEqual(10);
  expect(coverage(p).percent).toBe(100);
});
it("freezes client statements, never rewritten fields", () => {
  const x = lockScope({
    ...p,
    edits: { [analyze(p).items[0].id]: "private" },
    extra: ["my task"],
  });
  expect(JSON.stringify(x?.versions)).not.toContain("private");
  expect(JSON.stringify(x?.versions)).not.toContain("my task");
  expect(lockScope(locked)).toBeNull();
  expect(lockScope(start("Hello"))).toBeNull();
});
it("holds first-time features even without scope-change wording", () => {
  const v = lockScope(sample)!;
  const a = previewReply(v, "We need a booking form.");
  expect(a.items.find((x) => x.quote === "booking form")?.pending).toBe(true);
  expect(a.items.filter(task).map((x) => x.quote)).toEqual(["website"]);
});
it("requires a decision on every addition", () => {
  expect(changed.items.filter((x) => x.pending).map((x) => x.quote)).toEqual([
    "payment gateway",
    "login",
    "admin dashboard",
  ]);
  expect(changed.items.filter(task).map((x) => x.quote)).toEqual(
    analyze(p)
      .items.filter(task)
      .map((x) => x.quote),
  );
  expect(lockScope(changed.next)).toBeNull();
  expect(
    locked.versions[0].rows.every((x) => verified(locked.sources, x)),
  ).toBe(true);
});
it("calculates the ₹13,000 example and excludes private notes", () => {
  const q = {
    ...changed.next,
    rate: "500",
    extra: ["private"],
    hours: Object.fromEntries(
      changed.items
        .filter((x) => x.pending)
        .map((x, i) => [x.id, ["6", "8", "12"][i]]),
    ),
  };
  const t = quoteFor(q, changed.items);
  expect(t.total).toBe(13000);
  expect(t.hours).toBe(26);
  expect(t.message).toContain("₹13,000");
  expect(t.message).not.toContain("private");
  expect(quoteFor({ ...q, rate: "" }, changed.items).message).toBe("");
  expect(recap(q, changed.items)).not.toContain("13,000");
  expect(quoteFor({ ...q, rate: "0" }, changed.items).valid).toBe(false);
});
it("leaves blank rows out of a quote and handles fractions", () => {
  const [first] = changed.items.filter((x) => x.pending);
  const t = quoteFor(
    {
      ...changed.next,
      rate: "40.50",
      currency: "USD",
      hours: { [first.id]: "1.25" },
    },
    changed.items,
  );
  expect(t.total).toBe(50.63);
  expect(t.message).toContain("$50.63");
  expect(t.message).not.toContain("login");
});
it("rejects altered history in imported reviews", () => {
  const data = JSON.stringify({
    app: "BriefReady",
    version: 3,
    review: locked,
  });
  expect(readDraft(data).versions).toEqual(locked.versions);
  expect(() =>
    readDraft(data.replace('"quote":"website"', '"quote":"app"')),
  ).toThrow();
});
it("preserves multiple snapshots and compares accepted changes", () => {
  const next = {
    ...changed.next,
    pending: Object.fromEntries(
      changed.items.filter((i) => i.pending).map((x) => [x.id, false]),
    ),
  };
  const v2 = lockScope(next)!;
  expect(v2.versions).toHaveLength(2);
  expect(compareScope(v2, analyze(v2).items, 0).added).toHaveLength(3);
  expect(compareScope(v2, analyze(v2).items, 1).added).toHaveLength(0);
  expect(locked.versions).toHaveLength(1);
});
it("reopens changed dates and preserves the original deadline", () => {
  const a = previewReply(locked, "Launch by 20 June 2027.");
  expect(compareScope(a.next, a.items).removed.map((x) => x.quote)).toContain(
    "12 May 2027",
  );
  expect(lockScope(a.next)).toBeNull();
});
it("keeps phase two out of launch work", () => {
  const a = analyze(
    start(
      "Build a website. We might need payments later, but don't include them in the first release.",
    ),
  );
  expect(a.items.filter(task).map((x) => x.quote)).toEqual(["website"]);
  expect(a.items.find((x) => x.field === "excluded")?.status).toBe("Confirmed");
});
it("reads common Hinglish phrases without silently settling the budget", () => {
  const a = analyze(
    start(
      "Bhai ek simple sa website chahiye, payment bhi hona chahiye aur next week tak complete kar dena. Budget baad mein discuss karenge. Hum content denge.",
    ),
  );
  expect(a.items.filter(task).map((x) => x.quote)).toEqual([
    "website",
    "payment",
  ]);
  for (const f of ["due", "budget", "style"])
    expect(a.items.find((x) => x.field === f)?.status).toBe("Unclear");
  expect(a.items.find((x) => x.field === "owner")?.status).toBe("Confirmed");
  expect(analyze(start("Login nahi chahiye.")).items.filter(task)).toHaveLength(
    0,
  );
});
it("keeps links scoped to the chosen questions", () => {
  const data = analyze(sample).items,
    q = questionSet(sample, data).selected;
  const payload = packet(q, data, false);
  const link = encode(payload);
  expect(link.startsWith("#respond=")).toBe(true);
  expect(decode(link)).toEqual(payload);
  expect(payload.statements).toHaveLength(0);
  expect(packet(q, data, true).statements).toEqual(["Deliverable — website"]);
  const reply = replyFrom(
    payload,
    ["Home, About", "", "12 May 2027", "₹50,000"],
    false,
  );
  expect(
    pairAnswers({ ...sample, sent: q }, reply).map((x) => x.number),
  ).toEqual([1, 3, 4]);
  expect(wrongList(reply, q)).toBe(false);
  expect(wrongList(reply, q.slice(1))).toBe(true);
  expect(decode("#respond=bad")).toBeNull();
  expect(encode({ ...payload, questions: ["a".repeat(5000)] })).toBe("");
});
it("reads v2 review files with missing v3 fields", () => {
  const raw = JSON.parse(JSON.stringify(sample));
  for (const k of ["versions", "hours", "currency", "rate", "weights"])
    delete raw[k];
  expect(schema.parse(raw)).toEqual(sample);
});
it("quarantines polite requests and leaves alternatives unresolved", () => {
  const a = previewReply(
    locked,
    "Can you also add online payments, login and an admin dashboard? Just small changes.",
  );
  expect(a.items.filter((x) => x.pending).map((x) => x.quote)).toEqual([
    "online payments",
    "login",
    "admin dashboard",
  ]);
  const b = previewReply(locked, "Could you add login or checkout?");
  expect(
    b.items.filter((x) => x.pending || (x.src === 1 && task(x))),
  ).toHaveLength(0);
  const c = previewReply(locked, "Could you add login?");
  const proposal = c.items.find((x) => x.pending)!;
  expect(proposal.quote).toBe("login");
  const included = analyze({ ...c.next, pending: { [proposal.id]: false } });
  expect(included.items.find((x) => x.id === proposal.id)?.manual).toBe(true);
});
it("distinguishes confirmations of different scopes with identical question lists", () => {
  const a = packet([], analyze(p).items, true),
    b = packet([], analyze(sample).items, true);
  const text = replyFrom(a, [], true);
  expect(wrongList(text, [], a.key)).toBe(false);
  expect(wrongList(text, [], b.key)).toBe(true);
});

it("counts the contact form once even when it appears in acceptance criteria", () => {
  expect(
    analyze(p)
      .items.filter(task)
      .map((x) => x.quote),
  ).toEqual(["3-page", "website", "contact form"]);
});
it("exports only the statements in the selected snapshot", () => {
  const text = snapshotText({ ...changed.next, extra: ["private"] }, 0);
  expect(text).toContain("₹25,000");
  expect(text).not.toMatch(/private|payment gateway|dashboard/);
});
it("prices a standalone dashboard request separately after locking a website", () => {
  const a = previewReply(locked, "Can you add a dashboard?");
  expect(a.items.filter((x) => x.pending).map((x) => x.quote)).toEqual([
    "dashboard",
  ]);
});
it("detects multiple reversals of a single exclusion", () => {
  const a = previewReply(
    start("Build a website. No login or payments."),
    "Add login and payments.",
  );
  expect(
    a.items
      .filter((x) => x.conflict && x.field === "features")
      .map((x) => x.quote),
  ).toEqual(["login", "payments"]);
  expect(a.items.filter(task).map((x) => x.quote)).toEqual(["website"]);
});
it("asks for an exact calendar date for a relative Hinglish deadline", () => {
  expect(
    analyze(start("Website 2 hafte mein chahiye.")).items.find(
      (i) => i.field === "due",
    )?.status,
  ).toBe("Unclear");
});
