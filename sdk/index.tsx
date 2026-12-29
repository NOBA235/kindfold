import { exact, type PublicTemplate, projectQuestion } from "./core.ts";

export * from "./core.ts";
export type PublicView = { template: PublicTemplate; question: ReturnType<typeof projectQuestion> };
export function Disclosure({ template, question }: PublicView) {
  const checked = projectQuestion(
    template,
    question.templateId,
    question.fieldId,
    question.questionId,
  );
  if (!exact(question, checked)) throw Error("Unexpected public fields");
  return (
    <section>
      <strong>
        {template.title} · {template.label}
      </strong>
      <p>{template.questions[checked.questionId]}</p>
      <details>
        <summary>Public fields</summary>
        <pre>{JSON.stringify(checked, null, 2)}</pre>
      </details>
    </section>
  );
}
export function HelperRenderer(props: PublicView) {
  return (
    <article>
      <dl>
        {props.template.rows.map((label) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              <span className="blank">
                <span className="sr">Blank</span>
              </span>
            </dd>
          </div>
        ))}
      </dl>
      <Disclosure {...props} />
    </article>
  );
}
