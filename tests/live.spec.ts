import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { project, suggest } from "../src/domain";
import { field, passage, questions } from "../src/public";

const click = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const helperUrl = "http://localhost:4101";
const publisher = "http://localhost:4102";
test("two private fixtures give the relay the same public projection", async ({ browser }) => {
  const projections: unknown[] = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    const owner = await browser.newContext(),
      helper = await browser.newContext();
    const a = await owner.newPage(),
      b = await helper.newPage();
    const markers = ["Name", "ID", "Amount", "file"].map((v) => v + randomUUID());
    const captured: string[] = [];
    for (const p of [a, b]) {
      p.on("console", (m) => captured.push(m.text()));
      p.on("request", (req) => {
        captured.push(req.url(), JSON.stringify(req.headers()), req.postData() || "");
        if (req.method() === "POST") {
          const data = req.postDataJSON();
          captured.push(JSON.stringify(data));
          if (req.url().startsWith("https://api.otari.ai/")) return;
          if (data.action === "create") {
            expect(data).toEqual({ action: "create", question: project("invoice_counts") });
            projections.push(data.question);
          } else if (data.action === "send") {
            expect(data).toEqual({
              action: "send",
              token: expect.any(String),
              guidance: suggest("paid_invoice_or_receipt"),
            });
          } else expect(Object.keys(data).sort()).toEqual(["action", "token"]);
        }
      });
      p.on("response", async (resp) => {
        if (resp.url().endsWith("/session") && resp.status() === 200)
          captured.push(JSON.stringify(await resp.json()));
      });
    }
    // Replace fixture literals only inside the test browser, never at a public endpoint.
    await a.route("**/app.js", async (route) => {
      let js = readFileSync("dist/owner/app.js", "utf8");
      ["Robert Miller", "AM 482 193", "$4,820.00", "Invoice.pdf"].forEach((s, i) => {
        js = js.replaceAll(s, markers[i]);
      });
      await route.fulfill({ contentType: "text/javascript", body: js });
    });
    await a.goto("/");
    for (const s of markers) await expect(a.locator("article")).toContainText(s);
    await a.setViewportSize({ width: 320, height: 667 });
    expect(await a.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await a.setViewportSize({ width: 1366, height: 768 });
    await a.route("https://api.otari.ai/**", (r) =>
      r.fulfill({ status: 401, json: { error: { message: "Test router unavailable" } } }),
    );
    await click(a, "Ask the guide");
    await a.locator("[data-agent-check=key]").fill("otk_dummylocal");
    await a.locator("[data-agent-check=input]").fill(`Invoice ${markers[0]}`);
    await a.locator("[data-agent-check=send]").click();
    await expect(a.locator("dialog[open]")).toContainText("The guide didn't answer");
    await a.keyboard.press("Escape");
    await click(a, "Start live session");
    await click(a, "Create private link");
    const link = await a.getByLabel("Private link").inputValue();
    expect(link).toMatch(/^http:\/\/localhost:4101\/#[-\w]{43}$/);
    await b.goto(link);
    await expect(b).toHaveURL(`${helperUrl}/`);
    await click(b, "Request access");
    await expect(b.locator("h1")).toHaveText("Waiting for approval.");
    await expect(b.locator("article")).not.toContainText(questions.invoice_counts);
    await click(a, "Approve helper");
    await expect(b.locator(".blank")).toHaveCount(4);
    await expect(b.getByText("Dad’s form")).toHaveCount(0);
    await click(b, "Export guidance");
    await click(b, "Test sample cases");
    await b.getByRole("checkbox").check();
    const download = b.waitForEvent("download");
    await click(b, "Download guidance");
    const raw = await readFile(await (await download).path(), "utf8");
    captured.push(raw);
    expect(JSON.parse(raw)).toEqual(suggest("paid_invoice_or_receipt"));
    await b.keyboard.press("Escape");
    await click(b, "Attach rule");
    await click(b, "Send guidance");
    await click(b, "Confirm and send");
    await expect(a.locator("h1")).toHaveText("Review the rule.");
    await expect(b.locator("h1")).toHaveText("Guidance sent.");
    const before = await b.locator("main").ariaSnapshot();
    await owner.setOffline(true);
    await click(a, "Check my example");
    await expect(a.locator("h1")).toHaveText("One thing is missing.");
    await click(a, "Try a paid invoice");
    await expect(a.locator("h1")).toHaveText("That covers this question.");
    expect(await b.locator("main").ariaSnapshot()).toEqual(before);
    captured.push(
      await b.content(),
      await b.locator("body").ariaSnapshot(),
      readFileSync("dist/helper/app.js", "utf8"),
    );
    for (const p of [a, b])
      captured.push(
        await p.evaluate(() => JSON.stringify([localStorage, sessionStorage, document.cookie])),
      );
    for (const s of [
      ...markers,
      "Robert Miller",
      "AM 482 193",
      "$4,820.00",
      "Invoice.pdf",
      "One thing is missing.",
      "That covers this question.",
    ])
      expect(
        captured.some((c) => c.includes(s)),
        s,
      ).toBe(false);
    await owner.setOffline(false);
    await click(a, "End session");
    await click(a, "Confirm revocation");
    await expect(b.locator("h1")).toHaveText("This help session has ended.");
    await owner.close();
    await helper.close();
  }
  expect(projections).toEqual([project("invoice_counts"), project("invoice_counts")]);
});

for (const approve of [false, true])
  test(`scripted router drives real browser peer · ${approve ? "permit" : "decline"}`, async ({
    page,
  }) => {
    const hits: string[] = [];
    let calls = 0;
    const messages: string[] = [];
    page.on("request", (r) => {
      if (r.url().startsWith(publisher)) hits.push(r.url());
    });
    const raw = randomUUID(),
      key = `otk_${randomUUID()}`;
    await page.route("https://api.otari.ai/**", async (route) => {
      const request = route.request();
      const body = request.postDataJSON();
      expect(request.headers().authorization).toBe(`Bearer ${key}`);
      messages.push(JSON.stringify(body));
      const n = ++calls;
      const tool =
        n === 1 ? "alder_guide" : approve && n === 2 ? "website_read_policy_section" : null;
      const delta = tool
        ? {
            role: "assistant",
            tool_calls: [
              {
                index: 0,
                id: `call${n}`,
                type: "function",
                function: {
                  name: tool,
                  arguments: JSON.stringify(
                    n === 1 ? { request: questions.invoice_counts } : field,
                  ),
                },
              },
            ],
          }
        : { role: "assistant", content: "Sample section 4.2 reviewed." };
      const bodyText = `${[
        { delta, finish_reason: null },
        { delta: {}, finish_reason: tool ? "tool_calls" : "stop" },
      ]
        .map((c) => `data: ${JSON.stringify({ choices: [{ index: 0, ...c }] })}\n\n`)
        .join("")}data: [DONE]\n\n`;
      await route.fulfill({ contentType: "text/event-stream", body: bodyText });
    });
    await page.goto(helperUrl);
    await click(page, "Ask the guide");
    await page.locator("[data-agent-check=key]").fill(key);
    await page.locator("[data-agent-check=input]").fill(`Does my invoice count? ${raw}`);
    await click(page, "Send to Otari");
    await expect(page.getByText("Allow once")).toBeVisible();
    expect(hits).toHaveLength(0);
    await click(page, approve ? "Allow once" : "Decline");
    await expect(page.locator("dialog[open]")).toContainText(
      approve ? "Sample section 4.2 reviewed." : "Contact declined",
    );
    if (approve) {
      expect(hits).toContain(`${publisher}/alder_guide.network.json`);
      expect(hits).toContain(`${publisher}/bridge/action-bridge.html`);
      expect(messages.join("")).toContain(passage);
    } else expect(hits).toHaveLength(0);
    for (const marker of [key, raw]) expect(messages.join("")).not.toContain(marker);
    expect(
      await page.evaluate(() => JSON.stringify([localStorage, sessionStorage, document.cookie])),
    ).not.toContain(key);
  });
