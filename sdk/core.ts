export type PublicTemplate = {
  templateId: string;
  fieldId: string;
  title: string;
  label: string;
  rows: readonly string[];
  questions: Readonly<Record<string, string>>;
};
export type Reference = {
  templateId: string;
  fieldId: string;
  publisherId: string;
  ruleId: string;
  version: string;
  section: string;
  explanationId: string;
};
export type Outcome = "pass" | "missing" | "unknown";
export type Rule = { reference: Reference; outcomes: Readonly<Record<string, Outcome>> };

export function projectQuestion<const Q extends string>(
  template: PublicTemplate,
  templateId: string,
  fieldId: string,
  questionId: Q,
) {
  if (
    typeof questionId !== "string" ||
    template.templateId !== templateId ||
    template.fieldId !== fieldId ||
    !Object.hasOwn(template.questions, questionId)
  )
    throw Error("Unsupported public question");
  return { schema: "kindfold.question.v1", templateId, fieldId, questionId } as const;
}
export function exact(input: unknown, expected: Record<string, string>) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  return (
    Object.keys(input).length === Object.keys(expected).length &&
    Object.entries(expected).every(
      ([k, v]) => Object.hasOwn(input, k) && Reflect.get(input, k) === v,
    )
  );
}
export function guidance({
  templateId,
  fieldId,
  publisherId,
  ruleId,
  version,
  section,
  explanationId,
}: Reference) {
  return {
    schema: "kindfold.guidance.v1",
    templateId,
    fieldId,
    publisherId,
    ruleId,
    version,
    section,
    explanationId,
  } as const;
}
export function validRule(rule: Rule, input: unknown) {
  return exact(input, guidance(rule.reference));
}
export function evaluateLocal(rule: Rule, input: unknown, evidence?: string): Outcome | "conflict" {
  if (!validRule(rule, input)) return "conflict";
  if (typeof evidence !== "string" || !Object.hasOwn(rule.outcomes, evidence)) return "unknown";
  return rule.outcomes[evidence] ?? "unknown";
}
