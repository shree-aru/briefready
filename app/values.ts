export function calendarKey(text: string) {
  const s = text
    .toLowerCase()
    .replace(/(\d)(st|nd|rd|th)\b/g, "$1")
    .replace(/,|\bof\b/g, " ")
    .trim();
  let d = 0,
    m = 0,
    y = 0;
  if (/^\d{4}-\d\d-\d\d$/.test(s)) [y, m, d] = s.split("-").map(Number);
  else if (s.includes("/")) {
    const [a, b, c] = s.split("/").map(Number);
    if ((a <= 12 && b <= 12 && a !== b) || !c || c < 1000) return null;
    [d, m, y] = a > 12 ? [a, b, c] : [b, a, c];
  } else {
    const parts = s.split(/\s+/);
    const month = parts.find((a) => /^[a-z]/.test(a));
    if (!month) return null;
    m =
      "jan feb mar apr may jun jul aug sep oct nov dec"
        .split(" ")
        .indexOf(month.slice(0, 3)) + 1;
    const nums = parts.filter((a) => /^\d+$/.test(a)).map(Number);
    [d, y = 0] = nums;
  }
  if (
    !d ||
    m < 1 ||
    m > 12 ||
    d > new Date(Date.UTC(y || 2000, m, 0)).getUTCDate()
  )
    return null;
  return [y, m, d].join("-");
}
export const price =
  /(?:(?:[$₹€£]|USD|INR|EUR|GBP|Rs\.?)\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:k|lakhs?|lacs?|l|million|m)\b)?|\d[\d,]*(?:\.\d+)?(?:\s*(?:k|lakhs?|lacs?|l|million|m))?\s*(?:USD|INR|EUR|GBP|rupees|dollars)\b)/gi;
export function sameValue(field: string, s: string) {
  const norm = s.toLowerCase().replace(/[\s,-]/g, "");
  if (field === "due") return calendarKey(s) || norm;
  if (field === "budget") {
    const matched = s.match(price)?.[0];
    if (!matched || s.trim() !== matched) return norm;
    const value = norm
      .replace(/inr|rupees|rs\.?/, "₹")
      .replace(/usd|dollars/, "$")
      .replace("eur", "€")
      .replace("gbp", "£");
    const unit = value.match(/[₹$€£]/)?.[0];
    const amount = Number(value.match(/\d+(?:\.\d+)?/)?.[0]);
    return unit && amount
      ? unit +
          amount *
            (/k/.test(value) && !/lakh/.test(value)
              ? 1000
              : /l/.test(value)
                ? 100000
                : /m/.test(value)
                  ? 1000000
                  : 1)
      : norm;
  }
  if (field === "pages" || field === "screens") {
    const num = s.split(/[\s-]/)[0].toLowerCase();
    const i = "zero one two three four five six seven eight nine ten"
      .split(" ")
      .indexOf(num);
    if (i >= 0 || /^\d+$/.test(num) || num === "single")
      return String(num === "single" ? 1 : i >= 0 ? i : Number(num));
  }
  return norm;
}
export function pageList(line: string) {
  const match = line.match(
    /(?:\bpages?\s*(?:are|include|:|–|—|-)\s*|\b(?:with|including)\s+(?=home\b))(.+)/i,
  );
  if (!match) return;
  const list = match[1]
    .split(
      /(?:\s+(?:with|including|plus|and a |and an |for |by |we |budget |launch )|,\s*(?:budget|we |i |you |include|add |₹|\$))/i,
    )[0]
    .trim();
  if (
    !/[,/&]|\band\b/i.test(list) ||
    list.length > 240 ||
    /\b(?:maybe|possibly|or|later|not|without|exclude)\b/i.test(line)
  )
    return;
  return list;
}
