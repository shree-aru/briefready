import { test, expect, type Page } from "@playwright/test";
const button = (p: Page, name: string | RegExp) =>
  p.getByRole("button", { name, exact: typeof name === "string" });
const click = (p: Page, n: string | RegExp) => button(p, n).click();
async function fit(p: Page) {
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBe(true);
}
test("swap impact, risks and editable client reply", async ({ page }) => {
  await page.goto("./?sample=scope-change", { waitUntil: "networkidle" });
  await click(page, "Review request");
  await click(page, "Lock scope");
  const dlg = page.getByRole("dialog");
  await dlg.getByRole("checkbox").check();
  await click(page, "Lock version 1");
  await page
    .getByRole("complementary")
    .getByRole("button", { name: "Add reply" })
    .click();
  await click(page, "Try a swap");
  await click(page, "Review changes");
  await expect(dlg).toContainText("Proposed replacement");
  await expect(dlg).toContainText("availability calendar");
  await click(page, "Merge reply");
  await fit(page);
  await click(page, /^Risks/);
  await expect(dlg).toContainText("Unpriced work");
  await expect(dlg).toContainText("Schedule impact");
  await click(page, "Close");
  await click(page, "Draft reply");
  await page
    .getByLabel("Message goal")
    .selectOption({ label: "Decline unpaid work" });
  const draft = page.getByLabel("Message draft");
  await expect(draft).toHaveValue(/complete booking system/);
  await draft.fill("Could we adjust the timeline?");
  await click(page, "Copy message");
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe("Could we adjust the timeline?");
  await click(page, "Close");
  await click(page, "Accept swap");
  await click(page, "Brief");
  await expect(
    page.getByRole("checkbox", { name: /booking system/i }),
  ).toHaveCount(1);
  await expect(
    page.getByRole("checkbox", { name: /contact form/i }),
  ).toHaveCount(0);
  await fit(page);
});
test("industry questions reach the numbered client copy", async ({ page }) => {
  await page.goto("./", { waitUntil: "networkidle" });
  await click(page, "Brand identity");
  await click(page, "Review request");
  await click(page, /^Questions/);
  await click(page, "Usage rights");
  await click(page, "Copy questions");
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain("licensing");
  await page.getByLabel("Project type").selectOption({ label: "Video" });
  await click(page, "Runtime");
  await click(page, "Copy questions");
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain("finished edit");
  await fit(page);
});
test("save, switch, search, reload and remove a project without losing the other", async ({
  page,
}) => {
  await page.goto("./", { waitUntil: "networkidle" });
  for (const [sample, name, client] of [
    ["Brand identity", "Logo work", "Luna"],
    ["Mobile app", "Workout app", "Arun"],
  ]) {
    await click(page, sample);
    await click(page, "Review request");
    await click(page, "Recent projects");
    await page.getByLabel("Project name").fill(name);
    await page.getByLabel("Client name (optional)").fill(client);
    await click(page, "Save to projects");
    if (client === "Luna") {
      await click(page, "New request");
      await click(page, "Start new request");
    }
  }
  await click(page, "Recent projects");
  await page.getByLabel("Search projects").fill("luNA");
  await expect(button(page, "Open Workout app")).toHaveCount(0);
  await click(page, "Open Logo work");
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByRole("complementary")).toContainText("bakery");
  await click(page, "Recent projects");
  await click(page, "Remove Workout app");
  await click(page, "Remove saved copy");
  await expect(button(page, "Open Workout app")).toHaveCount(0);
  await expect(button(page, "Open Logo work")).toHaveCount(1);
  await fit(page);
});

test("backup restore creates separate copies and keeps the active draft", async ({
  page,
}) => {
  await page.goto("./?sample=scope-change", { waitUntil: "networkidle" });
  await click(page, "Review request");
  await click(page, "Recent projects");
  await page.getByLabel("Project name").fill("Studio");
  await click(page, "Save to projects");
  await click(page, "Recent projects");
  const file = page.waitForEvent("download");
  await click(page, "Back up all");
  const data = await file;
  const stream = await data.createReadStream();
  const pieces: Buffer[] = [];
  for await (const piece of stream) pieces.push(piece);
  await page
    .locator('input[aria-label="Choose project backup"]')
    .setInputFiles({
      name: data.suggestedFilename(),
      mimeType: "application/json",
      buffer: Buffer.concat(pieces),
    });
  await click(page, "Restore copies");
  await expect(button(page, "Open Studio")).toHaveCount(2);
  await click(page, "Close");
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByRole("complementary")).toContainText("₹25,000");
  await click(page, "Recent projects");
  await expect(button(page, "Open Studio")).toHaveCount(2);
});
