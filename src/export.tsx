import { useState } from "react";
import { Action, Modal, Source } from "./common";
import { type Evidence, type Explanation, evaluate, suggest } from "./domain";
import { log } from "./ledger";
import { explanations } from "./public";

const cases: Evidence[] = ["paid", "unpaid", "receipt", "estimate", "unknown"];
function Editor({ initial }: { initial: Explanation }) {
  const [id, choose] = useState(initial),
    [tested, test] = useState(false),
    [approved, approve] = useState(false);
  const [time] = useState(() => new Date().toLocaleTimeString());
  const rule = suggest(id);
  function download() {
    if (!approved || !tested) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(rule, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "kindfold-payment-v1.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    log("This browser", "Request local download", "Reviewed guidance IDs", "Requested");
  }
  return (
    <>
      <Source time={time} expanded />
      <label>
        Field and rule
        <select>
          <option>Proof of payment · § 4.2 v1.0</option>
        </select>
      </label>
      <label>
        Explanation
        <select
          value={id}
          onChange={(e) => {
            choose(e.target.value as Explanation);
            test(false);
            approve(false);
          }}
        >
          <option value="paid_invoice_or_receipt">When an invoice counts</option>
          <option value="receipt_instead">Using a receipt instead</option>
        </select>
      </label>
      <p>{explanations[id]}</p>
      {!tested ? (
        <Action onClick={() => test(true)}>Test sample cases</Action>
      ) : (
        <>
          <table>
            <thead>
              <tr>
                <th>Sample evidence</th>
                <th>Local check</th>
              </tr>
            </thead>
            <tbody>
              {cases.map((c) => (
                <tr key={c}>
                  <td>{c}</td>
                  <td>{evaluate(rule, c)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <details>
            <summary>Exact file contents</summary>
            <pre>{JSON.stringify(rule, null, 2)}</pre>
          </details>
          <label className="agree">
            <input type="checkbox" checked={approved} onChange={(e) => approve(e.target.checked)} />
            I reviewed the source, field and explanation.
          </label>
          <Action disabled={!approved} onClick={download}>
            Download guidance
          </Action>
          <p className="small">
            Local JSON file only. This does not publish anything or contact the applicant.
          </p>
        </>
      )}
    </>
  );
}
export function ExportRule({ initial }: { initial: Explanation }) {
  return (
    <Modal label="Export guidance" title="Review a reusable rule" style="link">
      <Editor initial={initial} />
    </Modal>
  );
}
