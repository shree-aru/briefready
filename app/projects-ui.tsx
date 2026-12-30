import { useEffect, useRef, useState } from "react";
import { Archive, FileDown, FolderOpen, Trash2, Upload } from "lucide-react";
import {
  decodeShelf,
  encodeShelf,
  importCopies,
  projectName,
  removeEntry,
  saveEntry,
  type Shelf,
} from "./projects";
import { industry } from "./insights";
import type { Project } from "./review";

type Props = {
  p: Project | null;
  shelf: Shelf;
  active: string;
  commit: (s: Shelf) => boolean;
  resume: (p: Project, id: string) => void;
  dirty: boolean;
  download: (blob: Blob, name: string) => void;
  close: () => void;
  saveFile: () => void;
};
export function ProjectList({
  p,
  shelf,
  active,
  commit,
  resume,
  dirty,
  download,
  close,
  saveFile,
}: Props) {
  const [query, search] = useState(""),
    [name, rename] = useState(p ? projectName(p) : ""),
    [client, clientName] = useState(p?.clientName || "");
  const [confirm, ask] = useState<{
    kind: "remove" | "open";
    id: string;
  } | null>(null);
  const [restore, stage] = useState<Shelf | null>(null);
  const [note, tell] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const notice = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (restore || confirm || note)
      notice.current?.scrollIntoView({ block: "center" });
  }, [restore, confirm, note]);
  const matches = shelf.entries.filter((e) =>
    [projectName(e.project), e.project.clientName, industry(e.project)]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const selected = shelf.entries.find((e) => e.id === confirm?.id);
  function update(s: Shelf) {
    if (commit(s)) {
      ask(null);
      stage(null);
      tell("");
      return true;
    }
    tell(
      "Couldn’t save changes. Export a backup first, check available browser storage or reload if you changed another tab.",
    );
    return false;
  }
  function save() {
    if (!p || !name.trim()) return;
    const next = { ...p, title: name.trim(), clientName: client.trim() };
    const data = saveEntry(shelf, active, next);
    if (update(data)) resume(next, data.active);
  }
  function open(id: string) {
    const e = shelf.entries.find((e) => e.id === id);
    if (!e) return;
    if (e.id === active) {
      close();
      return;
    }
    if (dirty && (confirm?.kind !== "open" || confirm.id !== id)) {
      ask({ id, kind: "open" });
      return;
    }
    if (update({ ...shelf, active: id })) resume(e.project, id);
  }
  return (
    <>
      <p>
        Projects stay in this browser. Saving here turns on autosave for that
        project. Back up important work before clearing browser data.
      </p>
      {p && (
        <div className="saveProject">
          <label>
            Project name
            <input
              className="box"
              value={name}
              maxLength={150}
              onChange={(e) => rename(e.target.value)}
            />
          </label>
          <label>
            Client name (optional)
            <input
              className="box"
              value={client}
              maxLength={100}
              onChange={(e) => clientName(e.target.value)}
            />
          </label>
          <button
            className="primary compact"
            disabled={!name.trim()}
            onClick={save}
          >
            <Archive />
            {active ? "Update details" : "Save to projects"}
          </button>
        </div>
      )}
      <div ref={notice} />
      {note && <p role="alert">{note}</p>}
      {restore ? (
        <div className="change">
          <p>
            Restore {restore.entries.length} project(s) as new copies on this
            device? Your current projects stay intact.
          </p>
          <div className="row wrap">
            <button className="small" onClick={() => stage(null)}>
              Cancel
            </button>
            <button
              className="primary compact"
              onClick={() => {
                try {
                  if (update(importCopies(shelf, restore))) {
                    tell("Backup restored as copies.");
                    search("");
                  }
                } catch {
                  tell("This backup exceeds the 100-project limit.");
                }
              }}
            >
              Restore copies
            </button>
          </div>
        </div>
      ) : null}
      {selected && confirm && (
        <div className="change">
          <p>
            {confirm.kind === "remove"
              ? "Remove “" +
                projectName(selected.project) +
                "” from this browser? This removes the saved copy and its versions."
              : "Open “" +
                projectName(selected.project) +
                "” and replace the unsaved work in this window?"}
          </p>
          <div className="row wrap">
            <button className="small" onClick={() => ask(null)}>
              Cancel
            </button>
            {confirm.kind === "open" && p && (
              <button className="small" onClick={saveFile}>
                Download current review
              </button>
            )}
            <button
              className="primary compact"
              onClick={() => {
                if (confirm.kind === "open") open(selected.id);
                else if (update(removeEntry(shelf, selected.id)))
                  tell("Saved copy removed.");
              }}
            >
              {confirm.kind === "remove"
                ? "Remove saved copy"
                : "Replace current draft"}
            </button>
          </div>
        </div>
      )}
      <h3>Recent projects · {shelf.entries.length}</h3>
      {!!shelf.entries.length && (
        <input
          className="box"
          type="search"
          aria-label="Search projects"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder="Search by project, client or type"
        />
      )}
      {!matches.length && (
        <p className="note">
          {shelf.entries.length
            ? "No matching projects."
            : "Nothing saved yet. Review a request and choose Save to projects here."}
        </p>
      )}
      {matches.map(({ id, project, updated }) => (
        <div className="row between change projectItem" key={id}>
          <button
            className="quiet"
            aria-label={"Open " + projectName(project)}
            onClick={() => open(id)}
          >
            <FolderOpen />
            <span>
              <b>{projectName(project)}</b>
              <small>
                {[
                  project.clientName,
                  industry(project),
                  project.sources.length - 1 + " replies",
                  project.versions.length
                    ? "v" + project.versions.length
                    : "Draft",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
              <small>
                {active === id ? "Open · " : ""}
                {new Date(updated).toLocaleString()}
              </small>
            </span>
          </button>
          <button
            className="icon"
            aria-label={"Remove " + projectName(project)}
            onClick={() => ask({ id, kind: "remove" })}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      <div className="row wrap lower">
        <button
          className="small"
          disabled={!shelf.entries.length}
          onClick={() =>
            download(
              new Blob([encodeShelf(shelf)], { type: "application/json" }),
              "BriefReady-projects.json",
            )
          }
        >
          <FileDown />
          Back up all
        </button>
        <input
          hidden
          ref={file}
          aria-label="Choose project backup"
          type="file"
          accept=".json"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            try {
              if (f.size > 16000000) throw Error();
              const incoming = decodeShelf(await f.text());
              if (!incoming.entries.length) throw Error();
              stage(incoming);
              tell("");
            } catch {
              tell(
                "Choose an unmodified BriefReady projects backup. For a single review use Privacy and storage.",
              );
            }
          }}
        />
        <button className="small" onClick={() => file.current?.click()}>
          <Upload />
          Restore backup
        </button>
      </div>
      <p className="note">
        Local copies and backups include messages and private edits. They are
        unencrypted.
      </p>
    </>
  );
}
