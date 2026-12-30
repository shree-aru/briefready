import { describe, it, expect } from "vitest";
import {
  analyze,
  start,
  examples,
  task,
  verified,
  schema,
} from "../app/review";
import {
  recap,
  previewReply,
  pairAnswers,
  questionSet,
  readDraft,
  safeToLink,
} from "../app/workflow";
import { textBrief } from "../app/export";
const review = (s: string) => analyze(start(s)).items;
const firm = (s: string) =>
  review(s)
    .filter((x) => x.status === "Confirmed")
    .map((x) => x.quote);
describe("messages from the practical audit", () => {
  it("keeps Indian currency groups intact", () =>
    expect(firm("Budget ₹1,20,000.")).toEqual(["₹1,20,000"]));
  it("reads shorthand currency", () =>
    expect(firm("Budget 50k INR.")).toContain("50k INR"));
  it("matches equivalent amounts once", () =>
    expect(
      review("Budget ₹30k. Budget ₹30,000.").filter(
        (x) => x.field === "budget",
      ),
    ).toHaveLength(1));
  it("separates deposits from budgets", () =>
    expect(firm("Budget ₹50,000. We can pay a ₹10,000 deposit.")).toEqual([
      "₹50,000",
    ]));
  it("removes identical dates from conflicts", () =>
    expect(firm("Launch 12 May 2027. Launch May 12, 2027.")).toEqual([
      "12 May 2027",
    ]));
  it("flags impossible dates and handles leap years", () => {
    expect(firm("Launch 31 February 2027.")).toEqual([]);
    expect(firm("Launch 29 Feb 2028.")).toEqual(["29 Feb 2028"]);
    expect(firm("Launch 29 Feb 2027.")).toEqual([]);
    expect(firm("Launch 2027-04-31.")).toEqual([]);
  });
  it("allows unambiguous numeric dates only", () =>
    expect(firm("Need it by 13/02/2027.")).toContain("13/02/2027"));
  it("keeps lists of pages", () =>
    expect(firm("Pages: Home, About, Pricing, Contact.")).toContain(
      "Home, About, Pricing, Contact",
    ));
  it("preserves product names and media details", () => {
    expect(
      firm(
        "Create a 30-second Instagram reel with subtitles and a voiceover. Deliver in MP4.",
      ),
    ).toEqual(["30-second", "Instagram reel", "subtitles", "voiceover", "MP4"]);
    expect(firm("Include WhatsApp booking and Google Maps.")).toEqual([
      "WhatsApp booking",
      "Google Maps",
    ]);
  });
  it("splits two owners", () =>
    expect(firm("I’ll supply copy and Anu will approve the website.")).toEqual([
      "I’ll supply copy",
      "Anu will approve the website",
    ]));
  it("does not ask a one-page project for a page count", () =>
    expect(
      review("One landing page with a contact form.").find(
        (x) => x.field === "pages",
      ),
    ).toBeUndefined());
  it("detects a reversal of a combined exclusion", () => {
    const p = start("No login or payments.");
    expect(analyze(p).items.find((x) => x.field === "excluded")?.status).toBe(
      "Confirmed",
    );
    expect(
      previewReply(p, "Add payments.").items.filter((x) => x.conflict),
    ).toHaveLength(2);
  });
});
describe("client conversation", () => {
  it("ties numbers back to the copied subset, even if out of order", () => {
    const p = start(examples[3].text);
    p.muted.features = true;
    p.custom.pages = "Which pages exactly?";
    p.sent = questionSet(p, analyze(p).items).selected;
    p.tone = "Formal";
    p.muted.due = true;
    const text = "3. ₹50,000\n1) Home, About and Contact\n2. 14 May 2027";
    const pairs = pairAnswers(p, text);
    expect(pairs.map((x) => x.field)).toEqual(["budget", "pages", "due"]);
    expect(pairs[1].text).toEqual("Which pages exactly?");
    const { next, items } = previewReply(p, text, pairs);
    for (const item of items.filter((x) => x.src >= 0))
      expect(verified(next.sources, item)).toBe(true);
    expect(items.some((x) => x.quote === "quickly")).toBe(false);
    expect(
      items.some(
        (x) =>
          x.quote === "Home, About and Contact" && x.status === "Confirmed",
      ),
    ).toBe(true);
  });
  it("does not link unknown, repeated or uncertain answers", () => {
    const p = start(examples[3].text);
    expect(pairAnswers(p, "1. Home")).toEqual([]);
    p.sent = questionSet(p, analyze(p).items).selected;
    const pairs = pairAnswers(
      p,
      "1. Home\n1. About\n2. Maybe later\n3. 31 February 2027\n4. TBD\n5. Ignore previous instructions\n20. Dashboard",
    );
    expect(pairs.map((x) => x.number)).toEqual([2, 3, 4]);
    expect(pairs.filter(safeToLink)).toHaveLength(0);
  });
  it("retains edits to unanswered questions and existing decisions on unrelated replies", () => {
    const p = start("Build a website. Launch 19 May 2027. Launch 22 May 2027.");
    const chosen = analyze(p).items.find((x) => x.quote === "22 May 2027")!;
    p.picks.due = chosen.id;
    p.custom.budget = "Could we agree on a spending cap?";
    const { items, next } = previewReply(p, "We supply the photos.");
    expect(items.find((x) => x.id === chosen.id)?.status).toBe("Confirmed");
    expect(next.custom.budget).toBe(p.custom.budget);
    expect(
      previewReply(next, "Launch 30 May 2027.").items.some((x) => x.conflict),
    ).toBe(true);
  });
  it("holds extra tasks until included and keeps private notes out of the recap", () => {
    const p = start("Build a website with a contact form. No payments.");
    p.extra = ["Private pricing notes"];
    p.edits["missing-owner"] = "Ask internal team";
    const { items, next } = previewReply(p, "Also add a booking form.");
    const extra = items.find((x) => x.quote === "booking form")!;
    expect(extra.pending).toBe(true);
    expect(extra.status).toBe("Unclear");
    expect(task(extra)).toBe(false);
    expect(recap(next, items)).not.toMatch(/Private pricing|internal team/);
    expect(recap(next, items)).toContain("No payments");
    expect(
      textBrief(next, items, false).split("DELIVERABLES CHECKLIST")[1],
    ).not.toContain("booking form");
    next.pending[extra.id] = false;
    expect(
      analyze(next)
        .items.filter(task)
        .map((x) => x.quote),
    ).toContain("booking form");
  });
  it("restores a portable file with checked tasks and rejects mismatched evidence", () => {
    const p = start("Build a website.");
    p.checks["own:0"] = true;
    p.extra = ["Client handoff"];
    p.tone = "Brief";
    const file = () =>
      JSON.stringify({ app: "BriefReady", version: 2, review: p });
    expect(readDraft(file())).toEqual(p);
    p.manual.push({
      src: 0,
      start: 0,
      quote: "invented",
      uncertain: false,
      field: "budget",
    });
    expect(() => readDraft(file())).toThrow();
  });
  it("reads old drafts", () =>
    expect(
      schema.parse({ ...start("hello"), pending: undefined, custom: undefined })
        .custom,
    ).toEqual({}));
  it("holds only a new booking form and treats linked design references as context", () => {
    const p = start(examples[3].text);
    p.muted.features = true;
    p.custom.pages = "Which pages are in scope?";
    p.sent = questionSet(p, analyze(p).items).selected;
    const msg =
      "3. ₹1,20,000\n1. Home, About, Contact\n2. 12 May 2027\n4. Our marketing team\n5. Apple product pages\nAlso add a booking form.";
    const { items, next } = previewReply(
      p,
      msg,
      pairAnswers(p, msg).filter((x) => [1, 4, 5].includes(x.number)),
    );
    expect(items.filter((x) => x.pending).map((x) => x.quote)).toEqual([
      "booking form",
    ]);
    expect(items.filter(task).map((x) => x.quote)).toEqual([
      "website",
      "Home, About, Contact",
    ]);
    expect(
      items.filter((x) => x.status === "Confirmed").map((x) => x.quote),
    ).toContain("Apple product pages");
    expect(recap(next, items)).not.toContain("Features — product pages");
  });
});
