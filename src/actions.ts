import { effective, explanations, field, passage, policy, questions } from "./public";

const reads = {
  list_supported_questions: [
    "List the public questions for reimbursement form v1.",
    () => questions,
  ],
  get_public_field: [
    "Identify the public proof of payment field on reimbursement v1.",
    () => ({ ...field, label: "Proof of payment" }),
  ],
  find_document_rules: [
    "Find reviewed evidence rules for reimbursement v1 proof of payment.",
    () => ({ ...policy, explanations }),
  ],
  read_policy_section: [
    "Read the exact sample policy and its citation.",
    () => ({
      ...policy,
      passage,
      effective,
      publisher: "Alder Mutual",
      source: `${ORIGINS.alder}/#section-4-2`,
    }),
  ],
} as const;
type Registry = { register(definition: object): void };
export function registerActions(actions: Registry) {
  for (const [name, [description, read]] of Object.entries(reads)) {
    const scoped = name === "find_document_rules" || name === "read_policy_section";
    const properties = scoped
      ? {
          templateId: { type: "string", enum: [field.templateId] },
          fieldId: { type: "string", enum: [field.fieldId] },
        }
      : {};
    actions.register({
      name,
      description,
      effect: "read",
      ...(BRIDGE
        ? {
            availability: "bridge",
            callerOrigins: Object.values(ORIGINS).filter((s) => s !== ORIGINS[SITE]),
          }
        : {}),
      inputSchema: {
        type: "object",
        properties,
        required: Object.keys(properties),
        additionalProperties: false,
      },
      execute: async (args: Record<string, unknown> = {}) => {
        if (
          !args ||
          Object.keys(args).length !== Object.keys(properties).length ||
          (scoped && (args.templateId !== field.templateId || args.fieldId !== field.fieldId))
        )
          return { ok: false, reason: "Unsupported field" };
        return read();
      },
    });
  }
}
