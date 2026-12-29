import { expect, test } from "@playwright/test";

test("compare blank paper, review and check two examples offline", async ({ page, context }) => {
  await page.goto("/");
  const click = async (name: string) => page.getByRole("button", { name, exact: true }).click();
  await click("See what Maya sees");
  await expect(page.locator("body")).not.toContainText("Robert Miller");
  await expect(page.locator(".blank")).toHaveCount(4);
  await click("Continue example");
  await click("Highlight field");
  await click("Read sample guide");
  await click("Attach rule");
  await click("Send guidance");
  await click("Confirm and send");
  await context.setOffline(true);
  await click("Check my example");
  await expect(page.locator("h1")).toContainText("missing.");
  await click("Add sample receipt");
  await expect(page.locator("h1")).toContainText("That covers");
  await click("Try a paid invoice");
  await expect(page.locator("article")).toContainText("Paid invoice.pdf");
  await click("Maya’s view");
  await expect(page.locator("article")).not.toContainText(".pdf");
  await click("Undo");
  await click("Restart");
  await expect(page.locator("article")).toContainText("Robert Miller");
});
