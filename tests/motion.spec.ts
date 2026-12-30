import { test, expect } from "@playwright/test";

// Test the rendered CSS rather than sampling an arbitrary frame of a transition.
for (const preference of ["no-preference", "reduce"] as const) {
  test("button and panel motion with " + preference, async ({ page }) => {
    const motion = preference === "no-preference";
    await page.emulateMedia({ reducedMotion: preference });
    await page.goto("./", { waitUntil: "networkidle" });
    const button = (name: string | RegExp) =>
      page.getByRole("button", { name, exact: typeof name === "string" });
    const animation = async (selector: string, name: string) => {
      await expect(page.locator(selector)).toHaveCSS(
        "animation-name",
        motion ? name : "none",
      );
    };

    await button("Scope change").click();
    await expect(button("Scope change")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await animation(".marker", "marker-nod");
    await button("Review request").click();
    await animation(".workspace .swash", "draw-ink");
    await button("Lock scope").click();
    await animation("dialog[open]", "open-sheet");
    await page.getByRole("dialog").getByRole("checkbox").check();
    await button("Lock version 1").click();
    await animation(".lockButton .locked", "stamp-in");
    await button(/^Questions/).click();
    await animation(".pane", "paper-in");
    await button("Formal tone").click();
    await expect(button("Formal tone")).toHaveAttribute("aria-pressed", "true");
    const slide = await page
      .locator(".tones")
      .evaluate((el) => getComputedStyle(el, "::before").transitionDuration);
    expect(slide !== "0s").toBe(motion);
    await button("Brief").click();
    await expect(
      page.getByRole("heading", { name: "Editable brief" }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}
