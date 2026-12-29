import { explanations, field, policy, questions } from "./public.ts";
export type Question = keyof typeof questions;
export type Explanation = keyof typeof explanations;
export function project(questionId: Question) {
  if (!Object.hasOwn(questions, questionId) || typeof questionId !== "string")
    throw Error("Unsupported topic");
  return { schema: "kindfold.question.v1", ...field, questionId } as const;
}
export function suggest(explanationId: Explanation) {
  if (!Object.hasOwn(explanations, explanationId) || typeof explanationId !== "string")
    throw Error("Unsupported explanation");
  return { schema: "kindfold.guidance.v1", ...policy, explanationId } as const;
}
export type Guidance = ReturnType<typeof suggest>;
export type Projection = ReturnType<typeof project>;
function exact(input: unknown, expected: Record<string, string>) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  return (
    Object.keys(input).length === Object.keys(expected).length &&
    Object.entries(expected).every(
      ([k, v]) => Object.hasOwn(input, k) && Reflect.get(input, k) === v,
    )
  );
}
export function validQuestion(input: unknown): input is Projection {
  return (Object.keys(questions) as Question[]).some((q) => exact(input, project(q)));
}
export function verified(input: unknown): input is Guidance {
  return (Object.keys(explanations) as Explanation[]).some((e) => exact(input, suggest(e)));
}
export type Evidence = "receipt" | "paid" | "unpaid" | "estimate" | "unknown";
export function evaluate(rule: unknown, item: Evidence) {
  if (!verified(rule)) return "conflict";
  switch (item) {
    case "receipt":
    case "paid":
      return "pass";
    case "estimate":
    case "unpaid":
      return "missing";
    default:
      return "unknown";
  }
}
export const conflict = "We couldn't verify this answer.";
