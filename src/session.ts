import { useEffect, useRef, useState } from "react";
import { conflict, type Guidance, type Projection, validQuestion, verified } from "./domain";
import { log } from "./ledger";
import { sendToRelay } from "./transport";

type Session = {
  token?: string;
  invite?: string;
  expires?: number;
  approved?: boolean;
  joined?: boolean;
  sent?: boolean;
  question?: Projection;
  guidance?: Guidance;
  ended?: boolean;
};
type Operation = "create" | "redeem" | "status" | "approve" | "send" | "end";

const relay = `${ORIGINS.owner}/session`;
export const endedMessage = "This help session has ended.";
export function useSession() {
  const [state, set] = useState<Session>({}),
    [busy, working] = useState(false),
    [error, report] = useState("");
  const [retry, tick] = useState(0);
  const version = useRef(0),
    lock = useRef(false);
  async function call(action: Operation, data: Record<string, unknown> = {}) {
    const read = action === "status";
    if (lock.current) return;
    const id = ++version.current;
    if (!read) {
      lock.current = true;
      working(true);
    }
    const fields =
      action === "create"
        ? "Public form, field, question"
        : action === "send"
          ? "Guidance IDs only"
          : "Session credential only";
    try {
      const response = await sendToRelay({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...(state.token ? { token: state.token } : {}), ...data }),
        cache: "no-store",
        credentials: "omit",
        redirect: "error",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(8000),
      });
      if (id !== version.current) return;
      if (response.status === 400 || response.status === 429) {
        log(relay, action, fields, "Refused");
        report(
          response.status === 429
            ? "Too many invitations. Try again in a minute."
            : "Request refused. Check session status.",
        );
        return;
      }
      if (!response.ok) throw Error();
      const result: Session = await response.json();
      if (id !== version.current) return;
      if (result.ended === true) {
        set({ ended: true });
        report("");
        log(relay, action, fields, "Ended");
        return;
      }
      if (
        !Number.isSafeInteger(result.expires) ||
        result.expires === undefined ||
        result.expires <= Date.now()
      )
        throw Error();
      const allowed =
        action === "create"
          ? ["token", "invite", "expires"]
          : action === "redeem"
            ? ["token", "expires"]
            : ["expires", "joined", "approved", "sent", SITE === "owner" ? "guidance" : "question"];
      if (
        Object.keys(result).some((k) => !allowed.includes(k)) ||
        (read && [result.joined, result.approved, result.sent].some((v) => typeof v !== "boolean"))
      )
        throw Error();
      if (!state.token && (!result.token || !/^[-\w]{43}$/.test(result.token))) throw Error();
      if (action === "create" && (!result.invite || !/^[-\w]{43}$/.test(result.invite)))
        throw Error();
      if (
        (SITE === "helper" && result.approved && !validQuestion(result.question)) ||
        (SITE === "owner" &&
          (result.sent || result.guidance !== undefined) &&
          (!result.approved || !result.sent || !verified(result.guidance)))
      ) {
        report(`${conflict} The field, publisher or version differs from the pinned rule.`);
        log(relay, action, fields, "Rejected");
        return;
      }
      if (
        !read ||
        state.approved !== result.approved ||
        state.sent !== result.sent ||
        state.joined !== result.joined
      )
        log(relay, action, fields, "Received");
      report("");
      set({ ...state, ...result });
    } catch {
      if (id !== version.current) return;
      if (read) tick((n) => n + 1);
      log(relay, action, fields, read ? "Unavailable" : "Unknown");
      report(
        read
          ? "Connection interrupted. Checking again…"
          : `Unknown outcome. ${state.token ? "Check status before trying again." : "A response was lost. Any unused invitation expires in ten minutes."}`,
      );
    } finally {
      if (!read) {
        working(false);
        lock.current = false;
      }
    }
  }
  useEffect(() => {
    if (!state.token || !state.expires || state.ended) return;
    const expiry = setTimeout(
      () => {
        version.current++;
        set({ ended: true });
      },
      Math.max(0, state.expires - Date.now()),
    );
    const timer =
      state.sent && SITE === "owner" ? undefined : setTimeout(() => void call("status"), 1600);
    return () => {
      clearTimeout(expiry);
      clearTimeout(timer);
    };
  }, [state, busy, error, retry]);
  const notice = error;
  return { state, busy, call, notice };
}
