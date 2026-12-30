import {
  labelFor,
  sourceName,
  task,
  type Project,
  type Finding,
} from "./review";
export function rowText(x: Finding) {
  return x.status === "Confirmed" ? x.quote : "To be confirmed";
}
export function textBrief(p: Project, items: Finding[], md: boolean) {
  const heading = (s: string) => (md ? "## " + s : s.toUpperCase());
  const plain = (s: string) =>
    md ? s.replace(/([\\\x60*_{}\[\]<>#|])/g, "\\$1") : s;
  const out = [
    (md ? "# " : "") +
      plain(p.title || "Project brief") +
      (p.title !== "Project brief" ? " (Added by you)" : ""),
    "",
  ];
  for (const status of ["Confirmed", "Unclear", "Missing"]) {
    const rows = items.filter((x) => x.status === status);
    if (!rows.length) continue;
    out.push(
      heading(
        status === "Confirmed"
          ? "Client statements"
          : status === "Unclear"
            ? "Needs clarification"
            : "Missing decisions",
      ),
    );
    for (const x of rows) {
      const name =
          (x.pending
            ? "New request (not included) · "
            : x.conflict
              ? "Conflict · "
              : "") + labelFor(x),
        edit = p.edits[x.id];
      const ref =
        x.src < 0
          ? ""
          : " (" +
            sourceName(x.src) +
            (x.manual ? ", selected by you" : "") +
            ")";
      out.push(
        "- " +
          name +
          ": " +
          (edit !== undefined
            ? "[Added by you] " +
              plain(edit || "To be confirmed") +
              (x.status !== "Confirmed" ? " · To be confirmed" : "")
            : plain(rowText(x))) +
          (x.quote
            ? (x.status !== "Confirmed" || edit !== undefined
                ? " — “" + plain(x.quote) + "”"
                : "") + ref
            : ""),
      );
    }
    out.push("");
  }
  out.push(heading("Deliverables checklist"));
  const tasks = items.filter(task);
  if (!tasks.length && !p.extra.some(Boolean)) out.push("- To be confirmed");
  function line(id: string, s: string, user: boolean) {
    return (
      "- [" +
      (p.checks[id] ? "x" : " ") +
      "] " +
      plain(s || "To be confirmed") +
      (user ? " (Added by you)" : "")
    );
  }
  for (const x of tasks) {
    const id = "task:" + x.id;
    out.push(
      line(
        id,
        p.edits[id] ?? p.edits[x.id] ?? x.quote,
        p.edits[id] !== undefined || p.edits[x.id] !== undefined,
      ),
    );
  }
  p.extra.forEach((s, i) => {
    if (s.trim()) out.push(line("own:" + i, s, true));
  });
  return out.join("\n");
}
