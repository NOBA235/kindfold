import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Action, Disclosure, Frame, Modal, QuestionPicker, Review, Source } from "./common";
import type { Guidance } from "./domain";
import { type Evidence, type Explanation, evaluate, type Question, suggest } from "./domain";
import { ImportRule } from "./import";
import { log } from "./ledger";
import { Live, PrivateCheck } from "./live";
import { Paper } from "./paper";
import { rows } from "./private";
import { explanations } from "./public";

function Owner() {
  const [imported, load] = useState<Guidance>();
  const [live, setLive] = useState(false);
  const [step, go] = useState(0),
    [compare, view] = useState<boolean | null>(null),
    [q, select] = useState<Question>("invoice_counts");
  const [explanation, choose] = useState<Explanation>("paid_invoice_or_receipt");
  const [time, setTime] = useState(""),
    [highlight, point] = useState(false);
  const [item, setItem] = useState<Evidence>("unpaid"),
    [checked, check] = useState(false),
    [ended, end] = useState(false);
  const hidden = compare ?? (step > 0 && step < 4);
  function change(value: Question) {
    select(value);
    choose(value === "alternatives" ? "receipt_instead" : "paid_invoice_or_receipt");
  }
  function next(n: number) {
    view(null);
    go(n);
    check(false);
    if (n === 3) {
      setTime(new Date().toLocaleTimeString());
      log("This browser", "Read bundled sample policy", "§ 4.2 · v1.0", "Read");
    }
  }
  function restart() {
    load(undefined);
    next(0);
    change("invoice_counts");
    point(false);
    setItem("unpaid");
    end(false);
  }
  function run(value: Evidence) {
    const result = evaluate(suggest(explanation), value);
    log("This browser", "Evaluate sample evidence", "None shared", "Local only");
    setItem(value);
    view(false);
    check(true);
    go(result === "pass" ? 5 : 4);
  }
  if (imported)
    return (
      <Frame restart={restart} question={q}>
        <section className="copy live">
          <PrivateCheck rule={imported} item={item} update={setItem} />
        </section>
        <Paper values={rows(item)} question={q} />
      </Frame>
    );
  if (live)
    return (
      <Live
        initial={q}
        close={() => {
          setLive(false);
          restart();
        }}
      />
    );
  const body = ended ? (
    <>
      <h1>
        Session <em>ended.</em>
      </h1>
      <p>No claim was submitted.</p>
      <Action onClick={restart}>Try again</Action>
    </>
  ) : step === 0 ? (
    <>
      <h1>
        Help me with
        <br />
        <em>just this part.</em>
      </h1>
      <p>
        Dad’s filing a claim. He needs Maya’s help with one question. Can he ask her without sending
        a screenshot?
      </p>
      <div className="actions">
        <Action onClick={() => next(1)}>See what Maya sees</Action>
        <Modal style="link" label="What’s shared?" title="Just one question">
          <Disclosure q={q} />
          <QuestionPicker q={q} change={change} />
        </Modal>
      </div>
      <p className="small">Sample data only. No paperwork is shared.</p>
    </>
  ) : step === 1 ? (
    <>
      <h1>
        One question.
        <br />
        <em>No paperwork.</em>
      </h1>
      <Disclosure q={q} />
      <p className="small">No private data has left the form.</p>
      <Action onClick={() => next(2)}>Continue example</Action>
    </>
  ) : step === 2 ? (
    <>
      <h1>
        Maya sees
        <br />
        <em>one question.</em>
      </h1>
      <p>She can point to the field and look up the sample rule without seeing Dad’s paperwork.</p>
      <QuestionPicker q={q} change={change} />
      <div className="actions">
        <Action onClick={() => next(3)}>Read sample guide</Action>
        <button className="link" onClick={() => point(!highlight)}>
          {highlight ? "Clear highlight" : "Highlight field"}
        </button>
      </div>
    </>
  ) : step === 3 ? (
    <>
      <h1>
        Send the rule,
        <br />
        <em>skip the files.</em>
      </h1>
      <Review time={time} explanation={explanation} choose={choose} send={() => next(4)} />
    </>
  ) : step === 4 && !checked ? (
    <>
      <h1>
        Back with <em>Dad.</em>
      </h1>
      <p>Maya’s suggestion</p>
      <p>{explanations[explanation]}</p>
      <Source time={time} />
      <p className="small">
        Verified against the pinned sample policy. Only this browser sees the result.
      </p>
      <Action onClick={() => run(item)}>Check my example</Action>
    </>
  ) : step === 4 ? (
    <>
      <h1>
        One thing is
        <br />
        <em>missing.</em>
      </h1>
      <p>The invoice has no payment confirmation. A receipt can show that Dad paid.</p>
      <Source time={time} />
      <div className="actions">
        <Action onClick={() => run("receipt")}>Add sample receipt</Action>
        <button className="link" onClick={() => end(true)}>
          Keep as is
        </button>
      </div>
    </>
  ) : (
    <>
      <h1>
        That covers
        <br />
        <em>this question.</em>
      </h1>
      <p>
        {item === "receipt"
          ? "The sample receipt confirms payment."
          : "The invoice is marked paid."}{" "}
        The same rule applies. Maya sees no result.
      </p>
      <Source time={time} />
      <div className="actions">
        <Action onClick={() => run(item === "paid" ? "receipt" : "paid")}>
          {item === "paid" ? "Try a receipt" : "Try a paid invoice"}
        </Action>
        <button onClick={() => run("unpaid")}>Undo</button>
        <button onClick={() => end(true)}>End session</button>
      </div>
      <p className="small">No claim was submitted.</p>
    </>
  );
  return (
    <Frame
      utility={
        <ImportRule
          load={(rule) => {
            setItem("unpaid");
            load(rule);
          }}
        />
      }
      start={() => setLive(true)}
      step={step}
      restart={restart}
      question={q}
    >
      <section className="copy">
        <div className="eyebrow">
          {step < 2
            ? "A private help session"
            : step < 4
              ? "Maya’s view · Sample guide"
              : "Dad’s private check"}
        </div>
        <div aria-live="polite">{body}</div>
        {step > 0 && !ended && (
          <button
            className="back"
            onClick={() => {
              if (checked) {
                next(4);
                setItem("unpaid");
              } else next(step - 1);
            }}
          >
            ← Back
          </button>
        )}
      </section>
      <Paper
        values={hidden ? undefined : rows(item)}
        toggle={(v) => {
          if (step === 0 && v) next(1);
          else if (step === 1 && !v) next(0);
          else view(v);
        }}
        question={q}
        highlight={highlight}
        checked={step === 5 && !hidden}
      />
    </Frame>
  );
}
createRoot(document.getElementById("root") as HTMLElement).render(<Owner />);
