import { test, expect } from "@playwright/test";
test("vague request, tone and edited export", async ({ page }) => {
  await page.goto("./");
  const click = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" }).click();
  await click("Vague request");
  await click("Review request");
  await expect(page.getByRole("button", { name: /Confirmed 1/ })).toBeVisible();
  await click(/Deliverable.*website/);
  await expect(page.locator("mark.focus")).toHaveText("website");
  await click(/^Questions/);
  await click("Formal tone");
  await click("Copy questions");
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain("clarification");
  await click("Brief");
  await page
    .getByRole("textbox", { name: "Budget", exact: true })
    .fill("Ask about spend");
  await click("Copy brief");
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain("[Added by you] Ask about spend");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("a conflict stays out of the checklist until reviewed", async ({
  page,
}) => {
  await page.goto("./");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Website redesign");
  await click("Review request");
  await page
    .getByRole("complementary")
    .getByRole("button", { name: "Add reply" })
    .click();
  await click("Try sample reply");
  await click("Review changes");
  await expect(page.getByRole("dialog")).toContainText("Conflict");
  await click("Merge reply");
  await click("Brief");
  await expect(page.getByRole("checkbox", { name: /payment/ })).toHaveCount(0);
  await click("Review");
  await page.getByRole("button", { name: "Use quote" }).last().click();
  await click("Brief");
  await expect(page.getByRole("checkbox", { name: /payment/ })).toHaveCount(1);
});
