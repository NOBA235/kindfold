import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Action, Frame, QuestionPicker, Review, Source } from "./common";
import { type Explanation, type Question, suggest } from "./domain";
import { ExportRule } from "./export";
import { Paper, Stage } from "./paper";
import { explanations, questions } from "./public";
import { endedMessage, useSession } from "./session";

const invite = location.hash.slice(1);
if (invite) history.replaceState(null, "", location.pathname);
function Workspace({
  question,
  send,
  sent,
}: {
  question?: Question;
  send?: (e: Explanation) => void;
  sent?: boolean;
}) {
  const [selected, select] = useState<Question>(question || "invoice_counts");
  const [time] = useState(() => new Date().toLocaleTimeString());
  const [explanation, choose] = useState<Explanation>(
    selected === "alternatives" ? "receipt_instead" : "paid_invoice_or_receipt",
  );
  const [highlight, set] = useState(false);
  return (
    <>
      <section className="copy live">
        <div className="eyebrow">Helper · Proof of payment</div>
        <h1>{sent ? "Guidance sent." : questions[selected]}</h1>
        {!question && (
          <QuestionPicker
            q={selected}
            change={(q) => {
              select(q);
              choose(q === "alternatives" ? "receipt_instead" : "paid_invoice_or_receipt");
            }}
          />
        )}
        <ExportRule initial={explanation} />
        {sent ? (
          <p>You shared a rule. Only the applicant can check their document or see the result.</p>
        ) : (
          <>
            <p className="small">
              Ask the guide above with a model key or use this pinned sample rule. You can suggest
              evidence, never edit a form.
            </p>
            <button className="link" onClick={() => set(!highlight)}>
              {highlight ? "Clear highlight" : "Highlight field"}
            </button>
            {send ? (
              <>
                <p className="small">
                  Sending delivers only the reviewed IDs via {ORIGINS.owner} to the applicant.
                </p>
                <Review
                  explanation={explanation}
                  choose={choose}
                  time={time}
                  send={() => send(explanation)}
                />
              </>
            ) : (
              <>
                <Source time={time} expanded />
                <p>{explanations[explanation]}</p>
              </>
            )}
          </>
        )}
      </section>
      <Paper
        question={selected}
        highlight={highlight}
        status="Blank template · No applicant details."
      />
    </>
  );
}
function Helper() {
  const { state, call, busy, notice } = useSession();
  return (
    <Frame live={!!invite} question={state.question?.questionId}>
      {!invite ? (
        <Workspace />
      ) : state.question && state.approved ? (
        <Workspace
          question={state.question.questionId}
          sent={state.sent}
          send={(e) => call("send", { guidance: suggest(e) })}
        />
      ) : (
        <>
          <section className="copy live">
            <div className="eyebrow">Private invitation</div>
            <h1>
              {state.ended
                ? endedMessage
                : state.token
                  ? "Waiting for approval."
                  : "Help with one question."}
            </h1>
            {state.ended ? (
              <a href="/">Open the public workspace</a>
            ) : state.token ? (
              <p>The applicant needs to approve you. Keep this tab open.</p>
            ) : (
              <>
                <p>
                  Redeem this one-time invitation at {ORIGINS.owner}. You’ll see a blank template
                  after approval and can return one rule.
                </p>
                <Action
                  disabled={busy || !!notice}
                  onClick={() => call("redeem", { token: invite })}
                >
                  Request access
                </Action>
              </>
            )}
          </section>
          <Stage>
            <article className="paper">
              <h2>Kindfold</h2>
              <p>No question shared.</p>
            </article>
          </Stage>
        </>
      )}
      {notice && (
        <p role="alert">
          {notice}
          {state.token ? (
            <button onClick={() => call("status")}>Check status</button>
          ) : (
            <a href="/">Open public guide</a>
          )}
        </p>
      )}
    </Frame>
  );
}
createRoot(document.getElementById("root") as HTMLElement).render(<Helper />);
