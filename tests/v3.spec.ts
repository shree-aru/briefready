import { test, expect, type Page } from "@playwright/test";
import { zipSync, strToU8 } from "fflate";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const review = async (p: Page, sample: string) => {
  await p.goto("./", { waitUntil: "networkidle" });
  await button(p, sample).click();
  await button(p, "Review request").click();
};
test("lock the original scope and separately quote three additions", async ({
  page,
}) => {
  await review(page, "Scope change");
  await button(page, "Lock scope").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("checkbox").check();
  await button(page, "Lock version 1").click();
  await expect(button(page, "Scope v1")).toBeVisible();
  await page
    .getByRole("complementary")
    .getByRole("button", { name: "Add reply" })
    .click();
  await button(page, "Try sample reply").click();
  await button(page, "Review changes").click();
  await button(page, "Merge reply").click();
  await expect(button(page, "Include")).toHaveCount(3);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await button(page, "Quote separately").click();
  await page.getByLabel("Hourly rate").fill("500");
  for (const [task, h] of [
    ["payment gateway", "6"],
    ["login", "8"],
    ["admin dashboard", "12"],
  ]) {
    await page.getByLabel("Hours for " + task).fill(h);
  }
  await expect(dialog).toContainText("₹13,000");
  await button(page, "Copy estimate").click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain("26 h");
  await button(page, "Close").click();
  await button(page, "Brief").click();
  await expect(
    page.getByRole("checkbox", {
      name: /login|payment gateway|admin dashboard/i,
    }),
  ).toHaveCount(0);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".paperPrint")).toBeVisible();
  await expect(page.locator(".paperPrint")).toContainText("₹25,000");
  await expect(page.locator(".paperPrint")).not.toContainText("₹13,000");
});
test("share a private preview, answer and review the matching list", async ({
  page,
  context,
}) => {
  await review(page, "Vague request");
  await page.getByRole("button", { name: /^Questions/ }).click();
  await button(page, "Create client link").click();
  await button(page, "Copy client link").click();
  const link = await page
    .getByRole("textbox", { name: "Client link" })
    .inputValue();
  expect(link).toContain("#respond=");
  const client = await context.newPage();
  await client.goto(link);
  await client
    .getByPlaceholder("Your answer")
    .first()
    .fill("Home, About, Contact");
  await button(client, "Copy response").click();
  const reply = await client
    .getByLabel("Your response", { exact: true })
    .inputValue();
  expect(reply).toContain("1. Home, About, Contact");
  await client.close();
  await button(page, "Close").click();
  await button(page, "Add client reply").click();
  await page.getByRole("dialog").getByRole("textbox").fill(reply);
  await button(page, "Review changes").click();
  await expect(page.getByRole("dialog")).toContainText("Home, About, Contact");
});
test("import text, Word, PDF and a screenshot without uploading the document", async ({
  page,
  context,
}) => {
  test.setTimeout(90000);
  const remote: string[] = [];
  const card = await context.newPage();
  await card.setViewportSize({ width: 960, height: 260 });
  await card.setContent(
    '<body style="padding:50px;font:50px Arial,sans-serif;background:white;color:black">Build a website</body>',
  );
  const png = await card.screenshot();
  const pdf = await card.pdf({ format: "A4" });
  await card.close();
  page.on("request", (r) => {
    if (
      /^https?:/.test(r.url()) &&
      (r.method() !== "GET" ||
        (new URL(r.url()).origin !== new URL(page.url()).origin &&
          page.url() !== "about:blank"))
    )
      remote.push(r.url());
  });
  await page.goto("./", { waitUntil: "networkidle" });
  await button(page, "Import file").click();
  const doc = zipSync({
    "word/document.xml": strToU8(
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Build a website</w:t></w:r></w:p></w:body></w:document>',
    ),
  });
  const chooser = page.getByLabel("Choose document or screenshot");
  const extracted = page.getByLabel("Extracted text");
  for (const [name, mimeType, buffer] of [
    ["sample.txt", "text/plain", Buffer.from("Build a website")],
    [
      "sample.docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      Buffer.from(doc),
    ],
    ["sample.pdf", "application/pdf", pdf],
    ["sample.png", "image/png", png],
  ] as const) {
    await test.step(name, async () => {
      await chooser.setInputFiles({ name, mimeType, buffer });
      await expect(extracted).toHaveValue(/Build a website/i, {
        timeout: 30000,
      });
      await extracted.fill("Corrected");
    });
  }
  await button(page, "Use text").click();
  await expect(page.locator("#request")).toHaveValue("Corrected");
  expect(remote).toEqual([]);
});

test("saved review restores its locked statements and print option", async ({
  page,
}) => {
  await review(page, "Scope change");
  await button(page, "Lock scope").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("checkbox").check();
  await button(page, "Lock version 1").click();
  await button(page, "Scope v1").click();
  const exportFile = page.waitForEvent("download");
  await dialog
    .getByRole("button", { name: "Save review", exact: true })
    .click();
  const file = await exportFile;
  const stream = await file.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk);
  await page.reload({ waitUntil: "networkidle" });
  await page.locator('input[aria-label="Open review file"]').setInputFiles({
    name: file.suggestedFilename(),
    mimeType: "application/json",
    buffer: Buffer.concat(chunks),
  });
  await button(page, "Open review").click();
  await button(page, "Scope v1").click();
  await expect(dialog.getByRole("button", { name: /Print v1/ })).toBeVisible();
  await dialog.getByText("View locked statements").click();
  await expect(dialog).toContainText("₹25,000");
});

test("README demo preloads the sample and respects remembered work", async ({
  page,
}) => {
  await page.goto("./?sample=scope-change", { waitUntil: "networkidle" });
  await expect(page.locator("#request")).toHaveValue(/₹25,000/);
  await button(page, "Vague request").click();
  await button(page, "Review request").click();
  await button(page, "Privacy and storage").click();
  await page.getByRole("checkbox", { name: /Remember this review/ }).check();
  await button(page, "Close").click();
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByRole("button", { name: /Confirmed 1/ })).toBeVisible();
  await expect(page.getByRole("complementary")).toContainText("quickly");
});
