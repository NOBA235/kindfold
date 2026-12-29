import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateLocal, guidance, projectQuestion } from "../sdk/core.ts";
import { admissions, transcriptRule } from "../src/admissions.ts";

test("admissions stages have independent references and outcomes", () => {
  const first = transcriptRule("initial"),
    last = transcriptRule("final");
  assert.equal(evaluateLocal(first, guidance(first.reference), "unofficial"), "pass");
  assert.equal(evaluateLocal(last, guidance(last.reference), "unofficial"), "missing");
  assert.equal(evaluateLocal(last, guidance(first.reference), "official"), "conflict");
  assert.equal(evaluateLocal(last, guidance(last.reference), "official"), "pass");
  assert.equal(evaluateLocal(first, guidance(first.reference), "toString"), "unknown");
  assert.throws(() => projectQuestion(admissions, "admissions-v1", "proof_of_payment", "initial"));
});
