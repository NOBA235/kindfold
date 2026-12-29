import { ArrowUpRight, X } from "lucide-react";
import { useRef, useState } from "react";
import { log } from "./ledger";
import { resolveTopic, topics } from "./public";

const providers = {
  Otari: ["https://api.otari.ai/api/v1", "alibaba/qwen3.8-flash"],
  OpenAI: ["https://api.openai.com/v1", "gpt-4o-mini"],
};
type Provider = keyof typeof providers;
type Consent = { kind: string; peerOrigin: string; requestText: string };
type Runtime = {
  Engine: new (
    options: object,
  ) => {
    loadTop(): Promise<unknown>;
    onConsent: (info: Consent) => Promise<string>;
    runTurn(text: string): Promise<{ text: string }>;
  };
};
const unavailable = "The guide didn't answer. Your form is unchanged.";
const nativeFetch = window.fetch.bind(window);
let active: { router: string; peer: boolean; topic: string; signal: AbortSignal } | undefined;
// Bound runtime requests without changing upstream files. Session traffic has its own transport.
window.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input.toString(), location.href);
  if (url.pathname === "/session" && url.origin === ORIGINS.owner) return nativeFetch(input, init);
  const run = active;
  const model = run && url.href.startsWith(`${run.router}/`);
  const peer = run?.peer && url.origin === ORIGINS.alder;
  if (url.origin !== location.origin && !model && !peer) throw Error("Unapproved origin");
  if (init?.headers && new Headers(init.headers).has("authorization") && !model)
    throw Error("Wrong router");
  const response = await nativeFetch(input, {
    ...init,
    redirect: "error",
    credentials: "omit",
    signal: AbortSignal.any([AbortSignal.timeout(30000), ...(run ? [run.signal] : [])]),
  });
  if (model || peer)
    log(
      url.origin,
      model ? "Model inference" : "Read published agent",
      model ? `${run?.topic} · public instructions and tools` : url.pathname,
      response.ok ? "Received" : "Unavailable",
    );
  return response;
};

export function Agent({
  initial = "",
  label = "Ask the guide",
}: {
  initial?: string;
  label?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [raw, setRaw] = useState(initial),
    [key, setKey] = useState(""),
    [provider, setProvider] = useState<Provider>("Otari");
  const [model, setModel] = useState(providers.Otari[1]),
    [result, setResult] = useState(""),
    [busy, setBusy] = useState(false);
  const [consent, setConsent] = useState<((allow: boolean) => void) | null>(null);
  const abort = useRef<AbortController | null>(null);
  const topic = resolveTopic(raw);
  const router = providers[provider][0];
  async function ask() {
    if (!key.trim() || key === "demo")
      return setResult("Enter a limited API key, or use the sample policy without a model.");
    if (!topic) return setResult("Choose a public question below. Your message stays here.");
    if (active || !model.trim()) return;
    setBusy(true);
    setResult("");
    const controller = new AbortController();
    abort.current = controller;
    const run = { router, peer: false, topic, signal: controller.signal };
    active = run;
    const timer = setTimeout(() => controller.abort(), 95000);
    let declined = false;
    try {
      const execute = async () => {
        const path = "/runtime/engine.js";
        const { Engine } = (await import(path)) as Runtime;
        const engine = new Engine({
          originUrl: location.origin,
          byokKey: key.trim(),
          routerOverride: router,
          modelOverride: model.trim(),
        });
        engine.onConsent = async (info) => {
          if (
            declined ||
            controller.signal.aborted ||
            info.kind !== "network" ||
            info.peerOrigin !== new URL(ORIGINS.alder).host ||
            info.requestText !== topic
          ) {
            log("Browser", "Check peer request", "Public topic only", "Blocked");
            return "decline";
          }
          const allow = await new Promise<boolean>((resolve) => setConsent(() => resolve));
          declined = !allow;
          run.peer = allow;
          log(ORIGINS.alder, "Consult published policy", topic, allow ? "Approved" : "Declined");
          return allow ? "allow" : "decline";
        };
        await engine.loadTop();
        if (controller.signal.aborted) throw Error();
        return (await engine.runTurn(topic)).text;
      };
      const answer = await Promise.race([
        execute(),
        new Promise<never>((_, reject) =>
          controller.signal.addEventListener("abort", () => reject(Error())),
        ),
      ]);
      setResult(
        declined
          ? "Contact declined. You can still use the pinned sample passage."
          : answer || unavailable,
      );
    } catch {
      setResult(unavailable);
    } finally {
      clearTimeout(timer);
      active = undefined;
      setConsent(null);
      setBusy(false);
    }
  }
  return (
    <>
      <button
        className="quiet"
        aria-controls="assistant"
        onClick={() => {
          if (initial) setRaw(initial);
          dialog.current?.showModal();
        }}
      >
        {label}
        <ArrowUpRight size={17} />
      </button>
      <dialog
        className="sheet"
        id="assistant"
        ref={dialog}
        onClose={() => {
          consent?.(false);
          abort.current?.abort();
        }}
      >
        <button className="close" aria-label="Close guide" onClick={() => dialog.current?.close()}>
          <X />
        </button>
        <h2>Ask the guide</h2>
        {consent ? (
          <>
            <p>
              Allow Alder Mutual at <strong>{ORIGINS.alder}</strong> to provide its public network
              and read-only evidence tools? The network runs here using your model.
            </p>
            <blockquote>{topic}</blockquote>
            <p>Public field only · alder-reimbursement-v1 / proof_of_payment</p>
            <div className="actions">
              <button
                className="primary"
                onClick={() => {
                  consent(true);
                  setConsent(null);
                }}
              >
                Allow once
              </button>
              <button
                onClick={() => {
                  consent(false);
                  setConsent(null);
                }}
              >
                Decline
              </button>
            </div>
          </>
        ) : (
          <>
            <fieldset disabled={busy}>
              <div className="pair">
                <label>
                  Provider
                  <select
                    value={provider}
                    onChange={(e) => {
                      const id = e.target.value as Provider;
                      if (id === provider) return;
                      setProvider(id);
                      setKey("");
                      setModel(providers[id][1]);
                    }}
                  >
                    {Object.keys(providers).map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Model
                  <input value={model} onChange={(e) => setModel(e.target.value)} />
                </label>
              </div>
              <label>
                API key · held in memory
                <input
                  type="password"
                  data-agent-check="key"
                  autoComplete="off"
                  value={key}
                  onChange={(e) => setKey(e.target.value)}
                />
              </label>
              <button
                data-agent-check="key-save"
                onClick={() => setResult(key ? "Ready for this tab." : "Enter a provider key.")}
              >
                Use key
              </button>{" "}
              <button
                onClick={() => {
                  setKey("");
                  setResult("");
                }}
              >
                Forget key
              </button>
              <label>
                Question · Enter sends the public preview below
                <input
                  data-agent-check="input"
                  value={raw}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && topic && !e.nativeEvent.isComposing) void ask();
                  }}
                  onChange={(e) => {
                    setRaw(e.target.value);
                    setResult("");
                  }}
                  placeholder="What if I only have an estimate?"
                />
              </label>
              {!topic && (
                <select
                  aria-label="Choose a public question"
                  value=""
                  onChange={(e) => setRaw(e.target.value)}
                >
                  <option value="">Choose a supported topic</option>
                  {Object.values(topics).map((q) => (
                    <option key={q}>{q}</option>
                  ))}
                </select>
              )}
              <p className="small">
                Runs in your browser. The remote model at {router} receives this approved question,
                public instructions and tool results. Your provider may charge you.
              </p>
              <blockquote aria-live="polite">{topic || "No matching question yet."}</blockquote>
              <button disabled={!topic} data-agent-check="send" className="primary" onClick={ask}>
                Send to {provider}
              </button>
            </fieldset>
            <div role="status">{busy ? "Consulting the guide…" : result && <p>{result}</p>}</div>
            <small>Model drafts can be wrong. Check the cited passage before reuse.</small>
          </>
        )}
      </dialog>
    </>
  );
}
