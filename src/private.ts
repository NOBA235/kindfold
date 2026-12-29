import type { Evidence } from "./domain";
export const documents: Record<Evidence, string> = {
  paid: "Paid invoice.pdf",
  unpaid: "Invoice.pdf",
  receipt: "Receipt.pdf",
  estimate: "Estimate.pdf",
  unknown: "Document.pdf",
};
export const sample = ["Robert Miller", "AM 482 193", "$4,820.00", "Invoice.pdf"];
export function rows(item: Evidence, values = sample) {
  return [...values.slice(0, 3), item === "unpaid" ? values[3] : documents[item]];
}
