import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { suggest } from "../src/domain";

test("a fresh applicant revalidates a local file and rejects stale guidance", async ({
  page,
  browser,
}) => {
  await page.goto("http://localhost:4101");
  await page.getByText("Export guidance").click();
  await page.getByText("Test sample cases").click();
  await page.getByRole("checkbox").check();
  const download = page.waitForEvent("download");
  await page.getByText("Download guidance").click();
  const bytes = await readFile(await (await download).path());
  const valid = suggest("paid_invoice_or_receipt");
  expect(JSON.parse(bytes.toString())).toEqual(valid);
  await page.close();
  const applicant = await browser.newPage();
  await applicant.goto("http://localhost:4100");
  await applicant.context().setOffline(true);
  await applicant.getByText("Use a rule").click();
  const input = applicant.getByLabel("Guidance file");
  for (const data of [
    { ...valid, version: "0.8" },
    { ...valid, note: "<html>" },
    { ...valid, files: "x".repeat(2000) },
  ]) {
    await input.setInputFiles({
      name: "stale.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(data)),
    });
    await expect(applicant.getByRole("alert")).toContainText("couldn't verify");
    await expect(applicant.locator("article")).toContainText("Invoice.pdf");
  }
  await input.setInputFiles({ name: "guide.json", mimeType: "application/json", buffer: bytes });
  await applicant.getByText("Review locally").click();
  await applicant.locator("select:visible").selectOption("unknown");
  await applicant.getByText("Check my example").click();
  await expect(applicant.getByText("Is this sample invoice marked paid?")).toBeVisible();
  await applicant.getByRole("button", { name: "Yes" }).click();
  await expect(applicant.locator("h1")).toContainText("That covers");
  await applicant.close();
});
