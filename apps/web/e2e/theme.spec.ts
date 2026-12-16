import { expect, test } from "@playwright/test";

const button = { name: "Tema escuro" };

test("the theme follows the system until the visitor chooses one", async ({ page }) => {
  const html = page.locator("html");
  const bar = page.locator('meta[name="theme-color"]');
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", button)).toHaveAttribute("aria-pressed", "true");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(html).toHaveAttribute("data-theme", "light");

  await page.getByRole("button", button).click();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(bar).toHaveAttribute("content", "#020617");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(2, 6, 23)");

  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", button)).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "Ver a grade" }).click();
  await expect(page).toHaveURL(/grade/);
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(bar).toHaveCount(1);

  // Back to the system's own theme: it is followed again.
  await page.getByRole("button", button).click();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(html).toHaveAttribute("data-theme", "dark");
});

test("the saved theme is set before the page is painted", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await page.route("**/_next/static/**/*.js", (route) => route.abort()); // React never starts
  await page.goto("/");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(2, 6, 23)");
});
