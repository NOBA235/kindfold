export const questions = {
  invoice_counts: "Does my invoice count?",
  alternatives: "What can I use instead?",
} as const;
export const topics = {
  ...questions,
  paid: "What if I have a paid invoice instead of a receipt?",
  estimate: "What if I only have an estimate?",
  versions: "Which version applies to this form?",
  overview: "How can the guide help with proof of payment?",
};
export const passage =
  "A receipt or an invoice marked paid can serve as proof of payment. An estimate or an invoice without payment confirmation cannot.";
export const field = { templateId: "alder-reimbursement-v1", fieldId: "proof_of_payment" } as const;
export const policy = {
  ...field,
  publisherId: "alder-demo",
  ruleId: "acceptable_payment_evidence",
  version: "1.0",
  section: "4.2",
} as const;
export const explanations = {
  paid_invoice_or_receipt:
    "A receipt or an invoice marked paid works. An invoice alone needs payment confirmation.",
  receipt_instead: "You can use a receipt instead. An estimate does not show payment.",
};
export const effective = "November 1, 2026";
export function resolveTopic(input: string) {
  const text = input.trim().toLowerCase();
  if (/estimate|quote|quotation/.test(text)) return topics.estimate;
  if (/unpaid|not paid|outstanding/.test(text)) return topics.invoice_counts;
  if (/\bpaid\b|settled/.test(text)) return topics.paid;
  if (/version|revision|effective/.test(text)) return topics.versions;
  if (/alternative|instead|receipt|substitute/.test(text)) return topics.alternatives;
  if (/invoice|bill|payment/.test(text)) return topics.invoice_counts;
  if (/\b(help|hello|guide|tools|hi)\b/.test(text)) return topics.overview;
  return "";
}
