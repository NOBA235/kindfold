import { useState } from "react";
import { evaluateLocal, guidance, HelperRenderer, projectQuestion } from "../sdk/index";
import { admissions, transcriptRule } from "./admissions";
export function Admissions() {
  const [stage, choose] = useState<"initial" | "final">("initial"),
    [doc, update] = useState("unofficial");
  const question = projectQuestion(admissions, admissions.templateId, admissions.fieldId, stage);
  const rule = transcriptRule(stage);
  return (
    <details>
      <summary>Try the SDK · Admissions</summary>
      <p>Independent fictional example. No school affiliation.</p>
      <label>
        Review stage
        <select
          value={stage}
          onChange={(e) => choose(e.target.value === "initial" ? "initial" : "final")}
        >
          <option value="initial">Initial review</option>
          <option value="final">Final review</option>
        </select>
      </label>
      <HelperRenderer template={admissions} question={question} />
      <p>
        Sample § {rule.reference.section} ·{" "}
        {stage === "initial"
          ? "An unofficial copy is accepted."
          : "An official transcript is required."}
      </p>
      <label>
        Private local fixture
        <select value={doc} onChange={(e) => update(e.target.value)}>
          <option value="unofficial">Unofficial copy</option>
          <option value="official">Official transcript</option>
        </select>
      </label>
      <p role="status">
        Local result ·{" "}
        {evaluateLocal(rule, guidance(rule.reference), doc) === "pass"
          ? "This transcript works."
          : "An official copy is missing."}
      </p>
    </details>
  );
}
