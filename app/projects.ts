import type { Project } from "./review";
import { readDraft } from "./workflow";
import { z } from "zod";

const storageKey = "briefready.projects.v4";
const legacy = "briefready.v1";
type Entry = { id: string; updated: string; project: Project };
export type Shelf = { active: string; entries: Entry[] };
const shape = z.object({
  app: z.literal("BriefReady projects"),
  version: z.literal(4),
  active: z.string().max(72),
  entries: z
    .array(
      z.object({
        id: z.string().min(1).max(72),
        updated: z.string().datetime(),
        project: z.unknown(),
      }),
    )
    .max(100),
});
export const empty = (): Shelf => ({ active: "", entries: [] });
export const encodeShelf = (data: Shelf) =>
  JSON.stringify({ app: "BriefReady projects", version: 4, ...data });
const validate = (review: unknown) =>
  readDraft(JSON.stringify({ app: "BriefReady", version: 4, review }));
export function decodeShelf(value: string): Shelf {
  const parsed = shape.parse(JSON.parse(value));
  const entries = parsed.entries.map((x) => ({
    ...x,
    project: validate(x.project),
  }));
  if (new Set(entries.map((x) => x.id)).size !== entries.length)
    throw Error("Duplicate project ID");
  return { active: parsed.active, entries };
}
export function saveEntry(s: Shelf, id: string, p: Project): Shelf {
  const entry = {
    id: id || crypto.randomUUID(),
    updated: new Date().toISOString(),
    project: p,
  };
  return {
    active: entry.id,
    entries: [entry, ...s.entries.filter((x) => x.id !== entry.id)],
  };
}
export function importCopies(s: Shelf, incoming: Shelf): Shelf {
  if (incoming.entries.length + s.entries.length > 100)
    throw Error("Too many projects");
  return {
    ...s,
    entries: [
      ...s.entries,
      ...incoming.entries.map((e) => ({ ...e, id: crypto.randomUUID() })),
    ].sort((a, b) => b.updated.localeCompare(a.updated)),
  };
}
export function removeEntry(s: Shelf, id: string): Shelf {
  return {
    active: s.active === id ? "" : s.active,
    entries: s.entries.filter((e) => e.id !== id),
  };
}
export function readShelf(): Shelf {
  const data = localStorage.getItem(storageKey);
  if (data) return decodeShelf(data);
  const old = localStorage.getItem(legacy);
  if (!old) return empty();
  const s = saveEntry(empty(), "legacy", validate(JSON.parse(old)));
  localStorage.setItem(storageKey, encodeShelf(s));
  localStorage.removeItem(legacy);
  return s;
}
export function writeShelf(next: Shelf, previous: Shelf) {
  if (next.entries.length > 100) throw Error("Too many projects");
  const current = localStorage.getItem(storageKey);
  if (
    (current !== null && current !== encodeShelf(previous)) ||
    (current === null && previous.entries.length)
  )
    throw Error("Another tab changed the project list");
  if (!next.entries.length) localStorage.removeItem(storageKey);
  else localStorage.setItem(storageKey, encodeShelf(next));
}
export function projectName(p: Project) {
  return p.title.trim() && p.title !== "Project brief"
    ? p.title
    : p.sources[0]
        .split(/[.?!\n]/)[0]
        .trim()
        .slice(0, 65) || "Untitled project";
}
