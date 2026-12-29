import { ArrowRight, BookOpen, RotateCcw, ScanEye, X } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { Admissions } from "./admissions-demo";
import { Agent } from "./agent";
import { type Explanation, project, type Question, suggest } from "./domain";
import { events, log } from "./ledger";
import { Mark } from "./paper";
import { effective, explanations, passage, policy, questions } from "./public";
import "./style.css";
import "./story.css";
export function Action({
  children,
  onClick,
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button disabled={disabled} className="primary" onClick={onClick}>
      {children}
      <ArrowRight size={20} />
    </button>
  );
}
export function Modal({
  label,
  children,
  title,
  style = "",
}: {
  label: ReactNode;
  children: ReactNode;
  title: string;
  style?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className={style}
        onClick={() => {
          setOpen(true);
          ref.current?.showModal();
        }}
      >
        {label}
      </button>
      <dialog ref={ref} aria-label={title} onClose={() => setOpen(false)}>
        <button className="close" aria-label="Close" onClick={() => ref.current?.close()}>
          <X />
        </button>
        <h2>{title}</h2>
        {open && children}
      </dialog>
    </>
  );
}
export function Disclosure({ q }: { q: Question }) {
  return (
    <>
      <p>Reimbursement claim · Proof of payment</p>
      <strong>{questions[q]}</strong>
      <p className="small">
        This topic can reveal context about a claim. Names, IDs, amounts and files stay here.
      </p>
      <details>
        <summary>Exact public fields</summary>
        <pre>{JSON.stringify(project(q), null, 2)}</pre>
      </details>
    </>
  );
}
export function Source({ time, expanded = false }: { time: string; expanded?: boolean }) {
  return (
    <details className="source" open={expanded}>
      <summary>
        <BookOpen size={16} /> Alder Mutual · § {policy.section} · v{policy.version}
      </summary>
      <blockquote>{passage}</blockquote>
      <p className="small">
        Sample policy · Effective {effective}
        <br />
        Pinned copy read at {time}
      </p>
      <a href={`${ORIGINS.alder}/#section-4-2`} target="_blank" rel="noreferrer">
        Open original at {ORIGINS.alder}
      </a>
    </details>
  );
}
export function QuestionPicker({ q, change }: { q: Question; change: (q: Question) => void }) {
  return (
    <label className="picker">
      Question on the note
      <select value={q} onChange={(e) => change(e.target.value as Question)}>
        {Object.entries(questions).map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Review({
  explanation,
  choose,
  send,
  time,
  extra,
}: {
  explanation: Explanation;
  choose: (e: Explanation) => void;
  send: () => void;
  time: string;
  extra?: ReactNode;
}) {
  const [attached, attach] = useState(false),
    [preview, show] = useState(false);
  return (
    <>
      <Source time={time} expanded={!attached} />
      {!attached ? (
        <Action onClick={() => attach(true)}>Attach rule</Action>
      ) : preview ? (
        <>
          <p className="small">Suggestion for Proof of payment · Alder Mutual § 4.2 v1.0</p>
          <p>{explanations[explanation]}</p>
          <details>
            <summary>Exact suggestion</summary>
            <pre>{JSON.stringify(suggest(explanation), null, 2)}</pre>
          </details>
          <div className="actions">
            <Action onClick={send}>Confirm and send</Action>
            <button onClick={() => show(false)}>Edit</button>
          </div>
        </>
      ) : (
        <>
          <label>
            Reviewed explanation
            <select value={explanation} onChange={(e) => choose(e.target.value as Explanation)}>
              <option value="paid_invoice_or_receipt">When an invoice counts</option>
              <option value="receipt_instead">Using a receipt instead</option>
            </select>
          </label>
          <p>{explanations[explanation]}</p>
          {extra}
          <Action onClick={() => show(true)}>Send guidance</Action>
        </>
      )}
    </>
  );
}
function Ledger() {
  const [, refresh] = useState(0);
  return (
    <>
      <p>
        Only Kindfold’s instrumented actions in this tab appear here. This cannot observe server
        logs, browser extensions or another person’s copies.
      </p>
      <button
        className="link"
        onClick={() => {
          if (!Object.hasOwn(project("invoice_counts"), "amount"))
            log(
              "This browser",
              "Sample guide asks for amount",
              "None",
              "Blocked before transmission",
            );
          refresh((n) => n + 1);
        }}
      >
        Try a request for the claim amount
      </button>
      {events.length === 0 ? (
        <p>No recorded actions.</p>
      ) : (
        <table>
          <thead>
            <tr>
              {["Destination", "Purpose", "Approved fields", "Outcome"].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {events.map(({ id, ...e }) => (
              <tr key={id}>
                {Object.entries(e).map(([k, v]) => (
                  <td key={k}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <details>
        <summary>Sanitized event data</summary>
        <pre>{JSON.stringify(events, null, 2)}</pre>
      </details>
    </>
  );
}
export function Frame({
  children,
  step,
  utility,
  live,
  start,
  restart,
  question,
}: {
  children: ReactNode;
  step?: number;
  utility?: ReactNode;
  live?: boolean;
  start?: () => void;
  restart?: () => void;
  question?: Question;
}) {
  return (
    <div className="frame">
      <header>
        <Mark />
        <nav>
          {SITE === "helper" && <Agent initial={question ? questions[question] : ""} />}
          <Modal label="How it works" title="Share the question. Keep the rest private.">
            <p>
              Choose a question and preview its public fields. A helper can point you to a rule.
              Your browser checks the sample documents privately.
            </p>
            <p>
              In a live session, only approve someone you expect. The link is a bearer invitation.
              Services can see network metadata and the public topic. Ending access cannot erase
              earlier copies.
            </p>
            <p>Fictional example only. No real records, uploads or submissions.</p>
            <Admissions />
          </Modal>
          {start && (
            <button className="outline" onClick={start}>
              Start live session
              <ArrowRight size={17} />
            </button>
          )}
        </nav>
      </header>
      <main className="spread">{children}</main>
      <footer>
        <span className="mode">
          {live
            ? "Live help session"
            : SITE === "helper"
              ? "Public guide workspace"
              : "Guided example · Sample data"}
        </span>
        <Modal
          label={
            <>
              <ScanEye size={17} />
              Privacy inspector
            </>
          }
          title="Privacy inspector"
        >
          <Ledger />
        </Modal>
        {SITE !== "helper" && <Agent initial={question ? questions[question] : ""} />}
        {utility}
        {restart && (
          <button onClick={restart}>
            <RotateCcw size={16} />
            Restart
          </button>
        )}
        {step !== undefined && (
          <div className="progress">
            <span className="sr">{`Step ${step + 1} of 6`}</span>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} className={i === step ? "current" : i < step ? "done" : ""} />
            ))}
          </div>
        )}
      </footer>
    </div>
  );
}
