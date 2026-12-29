import { createRoot } from "react-dom/client";
import { Agent } from "./agent";
import { effective, passage, policy, topics } from "./public";
import "./style.css";

function Publisher() {
  return (
    <div className="frame">
      <header>
        <strong className="brand">Alder Mutual</strong>
        <Agent />
      </header>
      <main className="spread">
        <section>
          <div className="eyebrow">Fictional policy guide</div>
          <h1>
            Proof of
            <br />
            <em>payment.</em>
          </h1>
          <p>Reimbursement form · Section {policy.section}</p>
          <p>
            Version {policy.version} · Effective {effective}
          </p>
          <p className="small">Sample policy only. No insurer affiliation or claim advice.</p>
        </section>
        <article className="stage">
          <div className="paper" id="section-4-2">
            <div className="mast">
              Alder Mutual <span>§ 4.2</span>
            </div>
            <h2>Payment evidence</h2>
            <blockquote>{passage}</blockquote>
            <details>
              <summary>{topics.paid}</summary>
              <p>Yes. The paid mark confirms payment.</p>
            </details>
            <details>
              <summary>{topics.estimate}</summary>
              <p>An estimate lists expected costs. It does not confirm payment.</p>
            </details>
          </div>
        </article>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root") as HTMLElement).render(<Publisher />);
