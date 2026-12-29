# @kindfold/forms

Build with `npm run build:sdk` from the repository root. From another project
run `npm install /path/to/kindfold/sdk`. React 18+ is required for the two
views. The core entry contains only data functions.

```tsx
import { projectQuestion, HelperRenderer, evaluateLocal, guidance } from "@kindfold/forms";

const template = {
  templateId: "school-v1",
  fieldId: "record",
  title: "Admissions",
  label: "Transcript",
  rows: ["Applicant"],
  questions: { initial: "Can I use a copy?" },
};
const question = projectQuestion(template, "school-v1", "record", "initial");
const preview = <HelperRenderer template={template} question={question} />;
const rule = {
  reference: {
    templateId: "school-v1",
    fieldId: "record",
    publisherId: "demo",
    ruleId: "copy",
    section: "1",
    version: "1",
    explanationId: "initial",
  },
  outcomes: { copy: "pass" },
} as const;
const suggestion = guidance(rule.reference);
const localResult = evaluateLocal(rule, suggestion, "copy");
```

For an existing form, replace a serialized form payload with the output of
`projectQuestion`. Render `Disclosure` before contact. Keep templates and
rule tables trusted, pin them on the receiving side, and apply `validRule`
to untrusted JSON. Only the last local call receives the private evidence type.
Keep that result out of network code. Use the example in src/admissions.ts
to migrate a second stage with a different rule. The SDK supplies no relay,
authentication, automatic extraction, or authority to submit a form.
