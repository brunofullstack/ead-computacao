import AxeBuilder from "@axe-core/playwright";
import { createDb } from "@ead/db";
import { user } from "@ead/db/schema";
import { expect, test, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";
import { randomIp, signIn, signUp, uniqueEmail } from "./helpers";

// Listed in ADMIN_EMAILS in playwright.config.ts
const adminEmail = "admin-e2e@example.com";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders({ "x-forwarded-for": randomIp() }));

/** Creates a confirmed account, without waiting for the e-mail. */
async function signInConfirmed(page: Page, email: string) {
  const db = createDb(process.env.TEST_DATABASE_URL!);
  try {
    await db.delete(user).where(eq(user.email, email));
    await signUp(page, email);
    await db.update(user).set({ emailVerified: true }).where(eq(user.email, email));
  } finally {
    await db.$client.end();
  }
  await signIn(page, email);
  await expect(page.getByRole("heading", { name: "Minha conta" })).toBeVisible();
}

test("an admin sees the dashboard, which meets WCAG AA", async ({ page }) => {
  await signInConfirmed(page, adminEmail);
  await page.getByRole("link", { name: "Abrir o painel administrativo" }).click();
  await expect(page.getByRole("heading", { name: "Painel", level: 1 })).toBeVisible();
  await expect(page.getByRole("term").filter({ hasText: "Contas" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Geometria Analítica" })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
});

test("anyone else gets a page not found", async ({ page }) => {
  expect((await page.goto("/admin"))!.url()).toContain("/entrar");

  await signInConfirmed(page, uniqueEmail());
  await expect(page.getByRole("link", { name: "Abrir o painel administrativo" })).toHaveCount(0);
  expect((await page.goto("/admin"))!.status()).toBe(404);
});
