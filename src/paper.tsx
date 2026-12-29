import { Check, Eye, FileText, LockKeyhole, UserRound, UsersRound } from "lucide-react";
import type { ReactNode } from "react";
import type { Question } from "./domain";
import { questions } from "./public";
export function Mark() {
  return (
    <div className="brand">
      <svg width="43" height="42" viewBox="0 0 44 44" aria-hidden="true">
        <path fill="#133f34" d="M2 5Q15 5 22 14V40Q13 34 2 34Z" />
        <path fill="#d6e685" d="M10 1Q22 6 25 14L22 40Q19 26 10 21Z" />
        <path fill="#398467" d="M42 4Q18 8 22 40Q30 33 42 32Z" />
        <path fill="#22624e" d="M42 4 22 40Q30 33 42 32Z" />
      </svg>
      Kindfold
    </div>
  );
}
export function Stage({ children }: { children: ReactNode }) {
  return (
    <div className="stage story">
      <svg className="lines" aria-hidden="true" viewBox="0 0 660 590" preserveAspectRatio="none">
        {[0, 180].map((angle) => (
          <g key={angle} transform={`rotate(${angle} 330 295)`}>
            {Array.from({ length: 27 }, (_, i) => i).map((i) => (
              <path
                key={`curve${i}`}
                d={`M -20 ${165 + i * 7} C ${146 + i * 5} ${140 + i * 9} ${20 + i * 8} ${-18 + i * 3} ${220 + i * 6} -15`}
              />
            ))}
          </g>
        ))}
      </svg>
      {children}
    </div>
  );
}
export function Paper({
  question,
  values,
  toggle,
  highlight = false,
  checked = false,
  status,
  children,
}: {
  question: Question;
  values?: string[];
  toggle?: (hidden: boolean) => void;
  highlight?: boolean;
  checked?: boolean;
  status?: string;
  children?: ReactNode;
}) {
  const hidden = !values;
  return (
    <Stage>
      {toggle ? (
        <fieldset aria-label="Compare perspectives" className="switch">
          <button aria-pressed={!hidden} onClick={() => toggle(false)}>
            <UserRound size={17} />
            Dad’s form
          </button>
          <button aria-pressed={hidden} onClick={() => toggle(true)}>
            <UsersRound size={18} />
            Maya’s view
          </button>
        </fieldset>
      ) : (
        <strong className="roleName">
          {hidden ? "Helper view · Public template" : "Applicant view · Private"}
        </strong>
      )}
      <div className="stack">
        <article className="paper claim">
          <div className="mast">
            <span>Alder Mutual</span>
            <span>Claim / 03</span>
          </div>
          <h2>Reimbursement claim</h2>
          <dl>
            {["Member name", "Member ID", "Claim amount", "Document"].map((name, i) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>
                  {values ? (
                    <>
                      {i === 3 && <FileText size={16} />}
                      {values[i]}
                    </>
                  ) : (
                    <span className="blank">
                      <span className="sr">Blank</span>
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <div className={`focusField ${highlight ? "pointed" : ""}`}>
            {checked ? <Check size={18} /> : <span className="dot" />}Proof of payment
          </div>
          <div className="note">{questions[question]}</div>
        </article>
      </div>
      <div className="caption" role="status">
        {hidden ? <Eye size={16} /> : <LockKeyhole size={15} />}
        {status ||
          (hidden ? "Maya sees the question and blank fields." : "Only Dad can see these details.")}
      </div>
      {children}
    </Stage>
  );
}
