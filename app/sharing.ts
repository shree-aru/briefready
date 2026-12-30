import { z } from "zod";
import { fields, type Project, type Finding } from "./review";
const shape = z.object({
  v: z.literal(1),
  key: z.string().regex(/^[a-z0-9]{1,12}$/),
  questions: z.array(z.string().trim().min(1).max(1800)).max(20),
  statements: z.array(z.string().max(12000)).max(100),
});
export type Packet = z.infer<typeof shape>;
export function listId(q: Project["sent"], context = "") {
  // A stable list identifier to catch replies to an earlier set of questions.
  let n = 0;
  for (const c of context + JSON.stringify(q.map((x) => [x.field, x.text])))
    n = (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0;
  return n.toString(36);
}
export function packet(
  q: Project["sent"],
  items: Finding[],
  include: boolean,
): Packet {
  const statements = include
    ? items
        .filter((x) => x.status === "Confirmed")
        .map((x) => fields[x.field][0] + " — " + x.quote)
    : [];
  return {
    v: 1,
    key: listId(q, statements.length ? JSON.stringify(statements) : ""),
    questions: q.map((x) => x.text),
    statements,
  };
}
export function encode(packet: Packet) {
  const bytes = new TextEncoder().encode(JSON.stringify(packet));
  if (
    bytes.length > 4300 ||
    !shape.safeParse(packet).success ||
    (!packet.questions.length && !packet.statements.length)
  )
    return "";
  return (
    "#respond=" +
    btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replace(/=+$/, "")
  );
}
export function decode(hash: string) {
  try {
    if (hash.length > 6000 || !/^#respond=[\w-]+$/.test(hash)) return null;
    const bytes = Uint8Array.from(
      atob(hash.slice(9).replaceAll("-", "+").replaceAll("_", "/")),
      (s) => s.charCodeAt(0),
    );
    const data = shape.parse(JSON.parse(new TextDecoder().decode(bytes)));
    return data.questions.length || data.statements.length ? data : null;
  } catch {
    return null;
  }
}
export function replyFrom(data: Packet, answers: string[], agree: boolean) {
  const lines = data.questions
    .map((_, i) =>
      answers[i]?.trim()
        ? i + 1 + ". " + answers[i].trim().replace(/[\r\n]+/g, " ")
        : "",
    )
    .filter(Boolean);
  if (agree && data.statements.length)
    lines.push("I confirm the listed project details.");
  return lines.length
    ? ["[BriefReady " + data.key + "]", ...lines].join("\n")
    : "";
}
export function wrongList(
  text: string,
  questions: Project["sent"],
  sentKey = "",
) {
  const tag = text.match(/^\[BriefReady ([a-z0-9]+)\]/m);
  return !!tag && tag[1] !== (sentKey || listId(questions));
}
