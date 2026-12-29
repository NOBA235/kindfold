import { useState } from "react";
import { Action, Modal } from "./common";
import { conflict, type Guidance, suggest, verified } from "./domain";
import { log } from "./ledger";
import { explanations } from "./public";

function Reader({ load }: { load: (g: Guidance) => void }) {
  const [invalid, fail] = useState(false),
    [rule, set] = useState<Guidance>();
  async function read(file?: File) {
    fail(false);
    set(undefined);
    if (!file) return;
    try {
      if (file.size > 1024) throw Error();
      const data = JSON.parse(await file.text());
      if (!verified(data)) throw Error();
      set(suggest(data.explanationId));
      log("This browser", "Validate guidance", "No upload", "Version matched");
    } catch {
      fail(true);
      log("This browser", "Validate guidance", "No upload", "Rejected");
    }
  }
  return (
    <>
      <p>
        Reuse a helper’s local guidance file. Choose only a Kindfold JSON file, never a personal
        document.
      </p>
      <label>
        Guidance file
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => void read(e.target.files?.[0])}
        />
      </label>
      {invalid && (
        <p role="alert">
          {conflict} Expected Alder Mutual § 4.2 v1.0 for Proof of payment. Check the source or try
          another file.
        </p>
      )}
      {rule && (
        <>
          <p>{explanations[rule.explanationId]}</p>
          <Action onClick={() => load(rule)}>Review locally</Action>
        </>
      )}
      <p className="small">
        To create a file, open the helper workspace and choose Export guidance.
      </p>
      <a href={ORIGINS.helper} target="_blank" rel="noreferrer">
        Open helper at {ORIGINS.helper}
      </a>
    </>
  );
}
export function ImportRule({ load }: { load: (g: Guidance) => void }) {
  return (
    <Modal label="Use a rule" title="Import guidance">
      <Reader load={load} />
    </Modal>
  );
}
