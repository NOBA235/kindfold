import { expect, test } from "@playwright/test";
import { suggest } from "../src/domain";

test("unavailable provider, rejected capability and a missing key leave the form untouched", async ({
  page,
}) => {
  const contacts: string[] = [];
  page.on("request", (req) => {
    if (new URL(req.url()).port !== "4100") contacts.push(req.url());
  });
  await page.route("https://api.otari.ai/**", (r) =>
    r.fulfill({ status: 401, json: { error: { message: "Unavailable" } } }),
  );
  await page.goto("/");
  const original = await page.locator("article").ariaSnapshot();
  await page.getByRole("button", { name: "Privacy inspector" }).click();
  await page.getByText("Try a request for the claim amount").click();
  await expect(page.locator("td").last()).toContainText("Blocked before transmission");
  await page.keyboard.press("Escape");
  await page.getByText("Ask the guide").first().click();
  await page.locator("[data-agent-check=send]").click();
  await expect(page.locator("dialog[open]")).toContainText("Enter a limited API key");
  expect(contacts).toHaveLength(0);
  await page.locator("[data-agent-check=key]").fill("otk_test");
  await page.locator("[data-agent-check=send]").click();
  await expect(page.locator("dialog[open]")).toContainText(
    "The guide didn't answer. Your form is unchanged.",
  );
  await page.keyboard.press("Escape");
  expect(await page.locator("article").ariaSnapshot()).toEqual(original);
  expect(contacts.every((url) => new URL(url).hostname === "api.otari.ai")).toBe(true);
});
test("a lost creation response never triggers a duplicate write", async ({ page }) => {
  let writes = 0;
  await page.route("**/session", async (r) => {
    writes++;
    await r.abort();
  });
  await page.goto("/");
  await page.getByText("Start live session").click();
  await page.getByText("Create private link").click();
  await expect(page.getByRole("alert")).toContainText("Unknown outcome");
  await expect(page.getByText("Create private link")).toBeDisabled();
  expect(writes).toBe(1);
});
test("a mismatched relay suggestion cannot start a check", async ({ page }) => {
  await page.route("**/session", async (r) => {
    const request = r.request().postDataJSON();
    if (request.action !== "status") return r.continue();
    await r.fulfill({
      json: {
        expires: Date.now() + 30000,
        joined: true,
        approved: true,
        sent: true,
        guidance: { ...suggest("receipt_instead"), publisherId: "wrong" },
      },
    });
  });
  await page.goto("/");
  await page.getByText("Start live session").click();
  await page.getByText("Create private link").click();
  await expect(page.getByRole("alert")).toContainText("couldn't verify");
  await expect(page.getByText("Check my example")).toHaveCount(0);
  await page.getByText("Revoke", { exact: true }).click();
  await page.getByText("Confirm revocation").click();
});
