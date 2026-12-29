import assert from "node:assert/strict";
import { test } from "node:test";
import { lifetime, Relay } from "../scripts/relay.ts";
import { project, suggest } from "../src/domain.ts";

function create() {
  const relay = new Relay();
  const question = project("alternatives");
  const call = (action: string, token: string) => ({ action, token });
  const created = relay.handle("owner", { action: "create", question }, 0) as {
    token: string;
    invite: string;
  };
  const redeemed = relay.handle("helper", call("redeem", created.invite), 1) as { token: string };
  return {
    relay,
    question,
    owner: created.token,
    helper: redeemed.token,
    invite: created.invite,
    call,
  };
}
test("no release before approval or second redemption", () => {
  const { relay, owner, helper, invite, call, question } = create();
  assert.ok(!("question" in relay.handle("helper", call("status", helper), 2)));
  assert.deepEqual(relay.handle("helper", call("redeem", invite), 2), { ended: true });
  assert.deepEqual(relay.handle("owner", call("status", helper), 2), { ended: true });
  assert.throws(() => relay.handle("helper", call("approve", helper), 2));
  assert.throws(() => relay.handle("helper", call("end", helper), 2));
  const send = { action: "send", token: helper, guidance: suggest("receipt_instead") };
  assert.throws(() => relay.handle("helper", send, 2));
  relay.handle("owner", call("approve", owner), 3);
  assert.deepEqual(
    Reflect.get(relay.handle("helper", call("status", helper), 4), "question"),
    question,
  );
  assert.throws(() =>
    relay.handle("helper", { ...send, guidance: { ...send.guidance, version: "9" } }, 4),
  );
  relay.handle("helper", send, 4);
  assert.throws(() => relay.handle("helper", send, 4));
  assert.deepEqual(
    Reflect.get(relay.handle("owner", call("status", owner), 4), "guidance"),
    send.guidance,
  );
  relay.handle("owner", call("end", owner), 5);
  assert.deepEqual(relay.handle("helper", call("status", helper), 6), { ended: true });
});
test("expiry and strict payloads", () => {
  const { relay, owner, call, question } = create();
  assert.throws(() => relay.handle("owner", { action: "create", question, extra: 1 }));
  assert.throws(() =>
    relay.handle("owner", { action: "create", question: { ...question, files: [] } }),
  );
  assert.deepEqual(relay.handle("owner", call("status", owner), lifetime), { ended: true });
});
