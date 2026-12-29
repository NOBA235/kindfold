import { evaluateLocal, exact, projectQuestion, type Rule, validRule } from "../sdk/core.ts";
import { explanations, field, policy, questions } from "./public.ts";
export type Question = keyof typeof questions;
export type Explanation = keyof typeof explanations;
export const template = {
  ...field,
  title: "Reimbursement claim",
  label: "Proof of payment",
  rows: ["Member name", "Member ID", "Claim amount", "Document"],
  questions,
};
export function project(questionId: Question) {
  return projectQuestion(template, field.templateId, field.fieldId, questionId);
}
export function suggest(explanationId: Explanation) {
  if (typeof explanationId !== "string" || !Object.hasOwn(explanations, explanationId))
    throw Error("Unsupported explanation");
  return { schema: "kindfold.guidance.v1", ...policy, explanationId } as const;
}
export type Guidance = ReturnType<typeof suggest>;
export type Projection = ReturnType<typeof project>;
const rules: Rule[] = (Object.keys(explanations) as Explanation[]).map((explanationId) => ({
  reference: { ...policy, explanationId },
  outcomes: { receipt: "pass", paid: "pass", unpaid: "missing", estimate: "missing" },
}));
export function validQuestion(input: unknown): input is Projection {
  return (Object.keys(questions) as Question[]).some((q) => exact(input, project(q)));
}
export function verified(input: unknown): input is Guidance {
  return rules.some((rule) => validRule(rule, input));
}
export type Evidence = "receipt" | "paid" | "unpaid" | "estimate" | "unknown";
export function evaluate(input: unknown, item: Evidence) {
  const rule = rules.find((r) => validRule(r, input));
  return rule ? evaluateLocal(rule, input, item) : "conflict";
}
export const conflict = "We couldn't verify this answer.";
