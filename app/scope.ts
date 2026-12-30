import {
  analyze,
  fields,
  labelFor,
  sourceName,
  task,
  verified,
  type Project,
  type Finding,
} from "./review";

export function coverage(p: Project, report = analyze(p)) {
  const rows = report.needed.map((f) => {
    const related = report.items.filter(
      (i) =>
        i.field === f ||
        (f === "pages" &&
          (i.field === "pageNames" ||
            (i.field === "deliverable" && /^landing page$/i.test(i.quote)))),
    );
    const done =
      related.some((i) => i.status === "Confirmed") &&
      !related.some((i) => i.status === "Unclear" && !i.pending);
    return { field: f, label: fields[f][0], done, weight: p.weights[f] ?? 1 };
  });
  const total = rows.reduce((n, r) => n + r.weight, 0);
  const points = rows.reduce((n, r) => n + (r.done ? r.weight : 0), 0);
  return {
    rows,
    percent: Math.round((100 * points) / total),
    answered: rows.filter((r) => r.done).length,
  };
}
export function lockScope(p: Project, items = analyze(p).items) {
  if (
    p.versions.length >= 12 ||
    items.some((x) => x.conflict || x.pending) ||
    !items.some(task)
  )
    return null;
  const rows = items
    .filter((x) => x.status === "Confirmed" && verified(p.sources, x))
    .map(({ id, field, src, start, quote, topic }) => ({
      id,
      field,
      src,
      start,
      quote,
      ...(topic ? { topic } : {}),
    }));
  if (!rows.length || rows.length > 300) return null;
  const lock = p.versions.at(-1);
  if (lock && JSON.stringify(lock.rows) === JSON.stringify(rows)) return null;
  return {
    ...p,
    versions: [
      ...p.versions,
      { saved: new Date().toISOString(), messages: p.sources.length, rows },
    ],
  };
}
export function compareScope(
  p: Project,
  items: Finding[],
  index = p.versions.length - 1,
) {
  const baseline = p.versions[index]?.rows ?? [];
  const firm = items.filter((x) => x.status === "Confirmed");
  return {
    added: firm.filter((x) => !baseline.some((y) => y.id === x.id)),
    removed: baseline.filter((x) => !firm.some((y) => y.id === x.id)),
    pending: items.filter((x) => x.pending),
    conflicts: items.filter((x) => x.conflict),
  };
}
export function money(value: number, currency: string) {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}
// Compute in hundredths of an hour and minor currency units. Round once per line.
export function quoteFor(p: Project, items: Finding[]) {
  const rate = Math.round(Number(p.rate) * 100);
  const rows = items
    .filter(
      (x) =>
        x.pending &&
        !x.swap?.removal &&
        verified(p.sources, x) &&
        Number(p.hours[x.id]) > 0,
    )
    .map((x) => {
      const units = Math.round(Number(p.hours[x.id]) * 100);
      const cents = Math.round((rate * units) / 100);
      return { ...x, units, cents };
    });
  const hours = rows.reduce((n, x) => n + x.units, 0) / 100;
  const total = rows.reduce((n, x) => n + x.cents, 0) / 100;
  const valid =
    !!rows.length &&
    rate > 0 &&
    rate <= 100000000 &&
    rows.every((r) => r.units <= 1000000 && r.cents > 0);
  const message = valid
    ? [
        "Thanks for the update! Here’s a separate estimate for the proposed work.",
        rows
          .map(
            (r) =>
              "• " +
              r.quote +
              (r.swap ? " (replacing " + r.swap.original + ")" : "") +
              " — " +
              r.units / 100 +
              " h · " +
              money(r.cents / 100, p.currency),
          )
          .join("\n"),
        "Estimated additional cost: " +
          money(total, p.currency) +
          " (" +
          hours +
          " h at " +
          money(rate / 100, p.currency) +
          "/h).",
        "Would you like me to add this work? I’ll confirm any schedule changes with you before starting.",
      ].join("\n\n")
    : "";
  return { rows, hours, total, valid, message };
}

export function snapshotText(p: Project, index: number) {
  const v = p.versions[index];
  if (!v) return "";
  const group = (heading: string, excluded: boolean) => {
    const rows = v.rows.filter((r) => (r.field === "excluded") === excluded);
    return rows.length
      ? [
          heading,
          ...rows.map(
            (r) =>
              "• " +
              labelFor(r) +
              " — “" +
              r.quote +
              "” (" +
              sourceName(r.src) +
              ")",
          ),
        ]
      : [];
  };
  return [
    "Recorded " +
      new Date(v.saved).toLocaleString("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "UTC",
      }) +
      " UTC",
    ...group("CLIENT STATEMENTS", false),
    ...group("EXCLUSIONS", true),
    "This version records the client wording reviewed at the time. Please confirm any changes in writing.",
  ].join("\n");
}
