import type { Finding } from "./review";

export type Swap = {
  previous: string;
  original: string;
  originalSrc: number;
  sentence: string;
  removal: boolean;
};
const clean = (s: string) =>
  s
    .trim()
    .replace(/^(?:the|a|an|our|existing|current)\s+/i, "")
    .replace(/\s+(?:please|instead)$/i, "")
    .trim();
const name = (s: string) =>
  clean(s)
    .toLowerCase()
    .replace(/[^\p{L}\d]/gu, "");

// Only pair a specific previous task with a single unambiguous target.
// A sentence that cannot safely be split stays visible as a question.
export function parseChange(raw: string, src: number, prior: Finding[]) {
  const sentence = raw.trim();
  const text = sentence.replace(/[?]+$/, "").trim();
  const match = text.match(
    /^(?:(?:just (?:one )?(?:small|quick) change|also|actually|instead)[,: -]+)?(?:(?:can|could|would) (?:you|we) |(?:we|i)(?: want to| need to| would like to) )?(?:please )?(?:(?:swap|replace|switch|change) (.{1,100}?) (?:with|for|to|into) (.{1,180})|(?:remove|drop|cut|skip|take out) (.{1,100})|(?:use |add |include )?(.{1,180}?) (?:instead of|in place of|rather than) (.{1,100}))$/i,
  );
  if (!match) return;
  if (
    !match[3] &&
    /\b(?:deadline|delivery date|launch date|budget|price)\b/i.test(text)
  )
    return;

  const old = clean(match[1] || match[3] || match[5]);
  const target = clean(match[2] || match[4] || "");
  const possible = prior.filter(
    (x) =>
      x.src < src &&
      !x.why &&
      [
        "features",
        "deliverable",
        "format",
        "pages",
        "screens",
        "quantity",
      ].includes(x.field) &&
      name(x.quote) === name(old),
  );
  const previous = possible[0];
  if (
    possible.length !== 1 ||
    !previous ||
    previous.pending ||
    prior.some((x) => x.swap?.previous === previous.id && x.pending) ||
    !old ||
    (!match[3] && (!target || name(old) === name(target))) ||
    /\b(?:if|unless|maybe|might|possibly|later|don't|not|without|and|or|except|but|until|by|budget|after|before|from|next week|never)\b|[,;₹$€£]/i.test(
      old + " " + target,
    )
  )
    return { uncertain: true } as const;
  const swap: Swap = {
    previous: previous.id,
    original: previous.quote,
    originalSrc: previous.src,
    sentence,
    removal: !!match[3],
  };
  return {
    uncertain: false,
    swap,
    quote: swap.removal ? sentence : target,
    field: swap.removal ? ("excluded" as const) : previous.field,
  } as const;
}
export const choiceLabel = (item: Finding) =>
  item.swap?.removal ? "Accept removal" : item.swap ? "Accept swap" : "Include";
export const describe = (item: Finding) =>
  item.swap?.removal
    ? "remove “" + item.swap.original + "”"
    : item.swap
      ? "replace “" + item.swap.original + "” with “" + item.quote + "”"
      : "add “" + item.quote + "”";
export function implications(x: Finding) {
  if (x.swap?.removal)
    return "Check whether any remaining tasks or acceptance criteria still depend on this work.";
  const q = x.quote;
  if (/booking|reservation|appointment/i.test(q))
    return "Will this use a booking service or need its own availability calendar and data storage? Check cancellations and reminders before pricing.";
  if (/payments?|checkout|razorpay|stripe/i.test(q))
    return "Confirm the payment provider, test access, fees and refund flow before pricing.";
  if (/login|registration|sign.in|account/i.test(q))
    return "Confirm sign-in methods, account recovery and user permissions.";
  if (/dashboard|admin|portal/i.test(q))
    return "Which roles, reports and editing permissions are required?";
  if (/pages?|screens?|videos?|posts?|reels?/i.test(q))
    return "Confirm the revised quantity and who will supply the extra content.";
  if (/logo|formats?|SVG|files?|design/i.test(q))
    return "Check the file formats, usage rights and revision rounds.";
  return "Check dependencies, delivery time and price before agreeing.";
}
