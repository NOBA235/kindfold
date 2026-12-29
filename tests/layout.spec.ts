import { expect, type Page, test } from "@playwright/test";

test("touch comparison at mobile size and 200% effective desktop scale", async ({ browser }) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 683, height: 384 },
  ]) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: true });
    const page = await context.newPage();
    await page.goto("http://localhost:4100");
    await page.getByRole("button", { name: "Maya’s view" }).tap();
    await expect(page.locator(".blank")).toHaveCount(4);
    await page.getByRole("button", { name: "Dad’s form" }).tap();
    await expect(page.locator(".claim")).toContainText("Robert Miller");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
    await context.close();
  }
});
const sizes = [
  [1440, 900],
  [1366, 768],
  [1024, 768],
  [390, 844],
  [320, 667],
  [683, 384],
  [910, 768],
];
const click = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
test("responsive walkthrough, consent, invitation and policy", async ({ page }) => {
  test.setTimeout(120000);
  async function capture(name: string) {
    await page.evaluate(() => document.fonts.ready);
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      const metrics = await page.evaluate(() => {
        const doc = document.documentElement;
        const field = document.querySelector(".focusField");
        const note = document.querySelector(".note")?.getBoundingClientRect();
        const range = document.createRange();
        if (field?.lastChild) range.selectNodeContents(field.lastChild);
        const text = range.getBoundingClientRect();
        return {
          overflow: doc.scrollWidth - doc.clientWidth,
          overlap: !!note && text.right > note.left && text.bottom > note.top,
          small: [...document.querySelectorAll("button")]
            .filter((b) => b.offsetHeight && b.offsetHeight < 44)
            .map((b) => b.textContent),
          unlabeled: [...document.querySelectorAll("button")].filter(
            (b) => !b.textContent?.trim() && !b.ariaLabel,
          ).length,
        };
      });
      expect
        .soft(metrics, `${name} ${width}`)
        .toEqual({ overflow: 0, overlap: false, small: [], unlabeled: 0 });
      await page.screenshot({
        path: `.artifacts/screens/${name}-${width}.png`,
        fullPage: true,
        maskColor: "#c9d1c6",
        mask: [page.locator("[aria-label='Private link']")],
      });
    }
  }
  await page.goto("/");
  await capture("owner");
  await click(page, "See what Maya sees");
  await capture("preview");
  await click(page, "Continue example");
  await click(page, "Read sample guide");
  await capture("source");
  await click(page, "Attach rule");
  await click(page, "Send guidance");
  await click(page, "Confirm and send");
  await click(page, "Check my example");
  await capture("missing");
  await click(page, "Add sample receipt");
  await capture("success");
  await click(page, "Restart");
  await click(page, "Start live session");
  await capture("consent");
  await click(page, "Create private link");
  await capture("invite");
  await click(page, "Revoke");
  await click(page, "Confirm revocation");
  await page.goto("http://localhost:4102");
  await capture("policy");
});
test("keyboard focus, public branch, reduced motion and two admissions stages", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "How it works" })).toBeFocused();
  await page.keyboard.press("Enter");
  await page.getByText("Try the SDK · Admissions").click();
  await expect(page.getByText("This transcript works.", { exact: false })).toBeVisible();
  await page.getByLabel("Review stage").selectOption("final");
  await expect(page.getByText("An official copy is missing.", { exact: false })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "How it works" })).toBeFocused();
  await click(page, "What’s shared?");
  await page.getByLabel("Question on the note").selectOption("alternatives");
  await page.keyboard.press("Escape");
  await expect(page.locator(".note")).toHaveText("What can I use instead?");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(page.locator(".blank").first()).toHaveCSS("animation-name", "none");
  await click(page, "Privacy inspector");
  await page.getByText("Try a request for the claim amount").click();
  await expect(page.getByRole("cell", { name: "Blocked before transmission" })).toBeVisible();
});
