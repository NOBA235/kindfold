import { useState } from "react";
import { Action, Disclosure, Frame, QuestionPicker, Source } from "./common";
import { type Evidence, evaluate, type Guidance, project, type Question } from "./domain";
import { log } from "./ledger";
import { Paper, Stage } from "./paper";
import { documents, rows } from "./private";
import { explanations } from "./public";
import { endedMessage, useSession } from "./session";

export function PrivateCheck({
  rule,
  item,
  update,
}: {
  rule: Guidance;
  item: Evidence;
  update: (item: Evidence) => void;
}) {
  const [time] = useState(() => new Date().toLocaleTimeString());
  const [checked, check] = useState(false);
  const outcome = checked ? evaluate(rule, item) : null;
  function run(next: Evidence) {
    update(next);
    check(true);
    log("This browser", "Evaluate sample evidence", "None shared", "Local only");
  }
  return (
    <>
      <div className="eyebrow">Private check · Sample data</div>
      <div aria-live="polite">
        <h1>
          {!checked
            ? "Review the rule."
            : outcome === "pass"
              ? "That covers this question."
              : outcome === "unknown"
                ? "One detail to check."
                : "One thing is missing."}
        </h1>
        {!checked ? (
          <p>Reviewed suggestion · {explanations[rule.explanationId]}</p>
        ) : (
          <p>
            {outcome === "pass"
              ? item === "receipt"
                ? "The receipt confirms payment."
                : "The invoice is marked paid."
              : outcome === "unknown"
                ? "Is this sample invoice marked paid?"
                : item === "estimate"
                  ? "An estimate shows a proposed cost, not payment."
                  : "This invoice has no payment confirmation."}
          </p>
        )}
      </div>
      <Source time={time} expanded={!checked} />
      <p className="small">
        Matched against the pinned sample policy. Results stay in this tab. No claim was submitted.
      </p>
      {!checked ? (
        <>
          <label>
            Local sample document
            <select value={item} onChange={(e) => update(e.target.value as Evidence)}>
              {Object.entries(documents).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <Action onClick={() => run(item)}>Check my example</Action>
        </>
      ) : (
        <div className="actions">
          {outcome === "unknown" ? (
            <>
              <Action onClick={() => run("paid")}>Yes</Action>
              <button onClick={() => run("unpaid")}>No</button>
            </>
          ) : (
            <>
              {item !== "receipt" && (
                <Action onClick={() => run("receipt")}>Add sample receipt</Action>
              )}
              {item !== "paid" && <button onClick={() => run("paid")}>Try a paid invoice</button>}
              {outcome === "pass" ? (
                <button onClick={() => run("unpaid")}>Undo</button>
              ) : (
                <button onClick={() => check(false)}>Keep as is</button>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}
function LinkPaper({ link, expires }: { link: string; expires: number }) {
  const [feedback, say] = useState("");
  return (
    <Stage>
      <article className="paper invitation">
        <div className="mast">
          Kindfold <span>Single use</span>
        </div>
        <h2>Invite a helper</h2>
        <p>Expires at {new Date(expires).toLocaleTimeString()}.</p>
        <input aria-label="Private link" readOnly value={link} onFocus={(e) => e.target.select()} />
        <div className="actions">
          <Action
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(link);
                say("Copied.");
              } catch {
                say("Clipboard unavailable. Select the link above and copy manually.");
              }
            }}
          >
            Copy link
          </Action>
          <a href={link} target="_blank" rel="noreferrer">
            Open helper view
          </a>
        </div>
        <p className="small" role="status">
          {feedback || "Keep this link private. Opening it yourself uses the invitation."}
        </p>
      </article>
    </Stage>
  );
}
export function Live({ initial, close }: { initial: Question; close: () => void }) {
  const [q, change] = useState(initial),
    [item, update] = useState<Evidence>("unpaid"),
    [confirm, review] = useState(false);
  const { state, call, busy, notice } = useSession();
  const active = !!state.token;
  const before = !active && !state.ended;
  return (
    <Frame live question={q}>
      <section className="copy live">
        {state.ended ? (
          <>
            <h1>{endedMessage}</h1>
            <p>No claim was submitted.</p>
            <Action onClick={close}>Return to example</Action>
          </>
        ) : state.guidance ? (
          <PrivateCheck rule={state.guidance} item={item} update={update} />
        ) : (
          <>
            <div className="eyebrow">Live help · {before ? "Owner preview" : "Invitation"}</div>
            <h1>
              {before
                ? "Review what leaves."
                : state.approved
                  ? "Helper connected."
                  : state.joined
                    ? "Someone wants to join."
                    : "Share the link."}
            </h1>
            {before && <QuestionPicker q={q} change={change} />}
            <Disclosure q={q} />
            {before ? (
              <>
                <p className="small">
                  The relay at {ORIGINS.owner} will hold these public fields for 10 minutes.{" "}
                  {location.protocol === "http:" ? "Local development session. " : ""}The first link
                  holder can request access. After approval they can read this question and return
                  one suggestion. Their identity is unverified.
                </p>
                <div className="actions">
                  <Action
                    disabled={busy || notice.startsWith("Unknown")}
                    onClick={() => call("create", { question: project(q) })}
                  >
                    Create private link
                  </Action>
                  <button onClick={close}>Back</button>
                </div>
              </>
            ) : state.approved ? (
              <p>Waiting for a reviewed rule. You can end access at any time.</p>
            ) : state.joined ? (
              <>
                <p>
                  Check with the person you invited before releasing the question. Anyone with the
                  link could have joined.
                </p>
                <Action disabled={busy} onClick={() => call("approve")}>
                  Approve helper
                </Action>
              </>
            ) : (
              <p>Waiting for a helper. You’ll approve access before they see the question.</p>
            )}
          </>
        )}
        {notice && (
          <p role="alert">
            {notice} {active && <button onClick={() => call("status")}>Check status</button>}
          </p>
        )}
        {active &&
          (confirm ? (
            <>
              <p className="small">
                Delete the session at {ORIGINS.owner}? Revoking stops future access. Copies already
                seen cannot be erased.
              </p>
              <div className="actions">
                <button disabled={busy} onClick={() => call("end")}>
                  Confirm revocation
                </button>
                <button onClick={() => review(false)}>Cancel</button>
              </div>
            </>
          ) : (
            <button className="back" onClick={() => review(true)}>
              {state.approved ? "End session" : "Revoke"}
            </button>
          ))}
      </section>
      {active && !state.joined && state.invite && state.expires ? (
        <LinkPaper link={`${ORIGINS.helper}/#${state.invite}`} expires={state.expires} />
      ) : (
        <Paper
          question={q}
          values={before ? undefined : rows(item)}
          status={
            before
              ? "Preview · The helper sees only this public template."
              : "Private · Only you see these details."
          }
        />
      )}
    </Frame>
  );
}
