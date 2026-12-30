import { useState } from "react";
import { Copy, Link2 } from "lucide-react";
import { Logo, Swash } from "./art";
import { LIMIT, type Project, type Finding } from "./review";
import { encode, packet, replyFrom, type Packet } from "./sharing";
export function Share({
  selection,
  items,
  onShare,
}: {
  selection: Project["sent"];
  items: Finding[];
  onShare: (key: string) => void;
}) {
  const [include, set] = useState(!selection.length),
    [result, save] = useState("");
  const data = packet(selection, items, include);
  const hash = encode(data);
  const url = location.origin + location.pathname + hash;
  return (
    <>
      <p>
        Anyone with this link can read the items below. The link contains the
        text. Share it privately and leave out sensitive information.
      </p>
      {items.some((x) => x.status === "Confirmed") && (
        <label>
          <input
            type="checkbox"
            checked={include}
            onChange={(e) => {
              set(e.target.checked);
              save("");
            }}
          />
          Include confirmed client statements
        </label>
      )}
      {data.statements.length > 0 && (
        <div className="linkDetails">
          {data.statements.map((s, i) => (
            <div key={i}>{s}</div>
          ))}
        </div>
      )}
      {data.questions.map((s, i) => (
        <div className="linkQuestion" key={i}>
          {i + 1}. {s}
        </div>
      ))}
      <p className="note">
        Clients fill in the form, copy their answers and send them back in your
        existing chat. There’s no account, tracking or automatic sync. This
        replaces the last copied question order.
      </p>
      {!hash && (
        <p role="alert">
          {data.questions.length + data.statements.length
            ? "Shorten your questions or leave out the statements to fit this link."
            : "Select a question or include confirmed statements."}
        </p>
      )}
      <button
        disabled={!hash}
        className="primary compact"
        onClick={async () => {
          onShare(data.key);
          try {
            await navigator.clipboard.writeText(url);
            save("Link copied");
          } catch {
            save("Copy the link below");
          }
        }}
      >
        <Link2 />
        Copy client link
      </button>
      {result && (
        <>
          <p role="status">{result}</p>
          <textarea
            className="box linkValue"
            aria-label="Client link"
            readOnly
            value={url}
            onFocus={(e) => e.target.select()}
          />
        </>
      )}
    </>
  );
}
export function Client({ data }: { data: Packet | null }) {
  const [answers, set] = useState<string[]>([]),
    [agree, tick] = useState(false),
    [notice, msg] = useState("");
  const reply = data ? replyFrom(data, answers, agree) : "";
  const reset = () => msg("");
  return (
    <>
      <header>
        <div className="nav">
          <div className="brand">
            <Logo />
            BriefReady
          </div>
          <small>Client review</small>
        </div>
      </header>
      <main className="clientForm sheet">
        {!data ? (
          <p>This link is incomplete. Please ask for a fresh one.</p>
        ) : (
          <>
            <h1>
              Review the{" "}
              <span>
                details
                <Swash />
              </span>
            </h1>
            <p>
              Check what your project contact sent you. Skip anything you’re
              unsure about. Don’t enter passwords, payment details or other
              sensitive information.
            </p>
            {!!data.statements.length && (
              <>
                <h2>Project details</h2>
                <div className="linkDetails">
                  {data.statements.map((s, i) => (
                    <div key={i}>{s}</div>
                  ))}
                </div>
                <label>
                  <input
                    type="checkbox"
                    checked={agree}
                    onChange={(e) => {
                      tick(e.target.checked);
                      reset();
                    }}
                  />
                  I confirm the listed project details.
                </label>
              </>
            )}
            {data.questions.map((s, i) => (
              <label className="answerField" key={i}>
                {i + 1}. {s}
                <textarea
                  maxLength={500}
                  className="box"
                  value={answers[i] || ""}
                  placeholder="Your answer"
                  onChange={(e) => {
                    let a = answers.slice();
                    a[i] = e.target.value;
                    set(a);
                    reset();
                  }}
                />
              </label>
            ))}
            <p>
              Copy your response and send it back to the person who shared this
              link. Your answers stay on this device until you share them.
            </p>
            {reply.length > LIMIT && (
              <p role="alert">Shorten your response to 6,000 characters.</p>
            )}
            <button
              className="primary compact"
              disabled={!reply || reply.length > LIMIT}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(reply);
                  msg(
                    "Copied. Paste your response in the original conversation.",
                  );
                } catch {
                  msg("Select your response below to copy it.");
                }
              }}
            >
              <Copy />
              Copy response
            </button>
            {notice && (
              <>
                <p role="status">{notice}</p>
                <textarea
                  className="box"
                  readOnly
                  value={reply}
                  aria-label="Your response"
                  onFocus={(e) => e.target.select()}
                />
              </>
            )}
          </>
        )}
      </main>
    </>
  );
}
