import assert from "node:assert/strict";
import test from "node:test";
import { evaluate, project, suggest, validQuestion, verified } from "../src/domain.ts";
import { resolveTopic, topics } from "../src/public.ts";

test("projection includes only versioned public identifiers", () => {
  const value = project("alternatives");
  assert.deepEqual(Object.keys(value), ["schema", "templateId", "fieldId", "questionId"]);
  assert.ok(validQuestion(value));
  for (const key of [...Object.keys(value), "file"])
    for (const v of [null, 12, ["invoice_counts"], "x".repeat(5000)])
      assert.equal(validQuestion({ ...value, [key]: v }), false);
});
test("a pinned rule produces local outcomes or suspends on conflict", () => {
  const rule = suggest("paid_invoice_or_receipt");
  assert.ok(verified(rule));
  for (const key of [...Object.keys(rule), "url"]) {
    const forged = { ...rule, [key]: "other" };
    assert.equal(evaluate(forged, "receipt"), "conflict");
  }
  assert.equal(evaluate(rule, "receipt"), "pass");
  assert.equal(evaluate(rule, "paid"), "pass");
  assert.equal(evaluate(rule, "unpaid"), "missing");
  assert.equal(evaluate(rule, "estimate"), "missing");
  assert.equal(evaluate(rule, "unknown"), "unknown");
});
test("raw questions reduce to public topics", () => {
  assert.equal(resolveTopic("my estimate for $245"), topics.estimate);
  assert.equal(resolveTopic("Is a settled bill acceptable?"), topics.paid);
  assert.equal(resolveTopic("private name"), "");
});
