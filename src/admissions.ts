import type { PublicTemplate, Rule } from "../sdk/core.ts";
export const admissions = {
  templateId: "admissions-v1",
  fieldId: "transcript",
  title: "Admissions",
  label: "Academic transcript",
  rows: ["Applicant", "Student ID", "School"],
  questions: {
    initial: "Does an unofficial transcript count for initial review?",
    final: "What transcript counts for final review?",
  },
} satisfies PublicTemplate;
export function transcriptRule(stage: "initial" | "final"): Rule {
  return {
    reference: {
      templateId: admissions.templateId,
      fieldId: admissions.fieldId,
      publisherId: "admissions-demo",
      ruleId: `${stage}_review`,
      section: stage === "initial" ? "2.1" : "2.2",
      version: "1.0",
      explanationId: stage === "initial" ? "copy_allowed" : "official_required",
    },
    outcomes: { unofficial: stage === "initial" ? "pass" : "missing", official: "pass" },
  };
}
