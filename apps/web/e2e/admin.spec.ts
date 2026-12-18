import AxeBuilder from "@axe-core/playwright";
import { createDb } from "@ead/db";
import { discipline, lesson, lessonProgress, user } from "@ead/db/schema";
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

const shot = (page: Page, name: string) =>
  process.env.SHOT_DIR &&
  page.screenshot({ path: `${process.env.SHOT_DIR}/${name}.png`, fullPage: true });

async function checkAccessibility(page: Page) {
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await page.reload();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  }
  await page.emulateMedia({ colorScheme: "light" });
}

test("an admin follows sign-ups and study, in pages that meet WCAG AA", async ({
  page,
  browser,
}) => {
  // A student with one lesson watched.
  const studentEmail = uniqueEmail();
  const other = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": randomIp() } });
  await signInConfirmed(await other.newPage(), studentEmail);
  await other.close();
  const db = createDb(process.env.TEST_DATABASE_URL!);
  try {
    const [student] = await db.select().from(user).where(eq(user.email, studentEmail));
    const [first] = await db
      .select({ id: lesson.id })
      .from(lesson)
      .innerJoin(discipline, eq(discipline.id, lesson.disciplineId))
      .where(eq(discipline.slug, "geometria-analitica"))
      .orderBy(lesson.position)
      .limit(1);
    await db.insert(lessonProgress).values({ userId: student!.id, lessonId: first!.id });
  } finally {
    await db.$client.end();
  }

  await signInConfirmed(page, adminEmail);
  await page.getByRole("link", { name: "Abrir o painel administrativo" }).click();
  await expect(page.getByRole("heading", { name: "Visão geral", level: 1 })).toBeVisible();
  await expect(page.getByRole("term").filter({ hasText: "Novos cadastros" })).toBeVisible();
  await expect(
    page.getByRole("list", { name: "Cadastros por dia" }).getByRole("button"),
  ).toHaveCount(30);
  await page.getByRole("link", { name: "7 dias" }).click();
  await expect(
    page.getByRole("list", { name: "Cadastros por dia" }).getByRole("button"),
  ).toHaveCount(7);
  // The table leaves out the days without sign-ups, and adds up the others.
  const signUps = page.getByRole("figure").filter({ hasText: "Cadastros por dia" });
  await expect(signUps).toContainText("de 7 dias");
  await signUps.getByText("Ver os valores em tabela").click();
  await expect(signUps.getByRole("row", { name: "Total" })).toBeVisible();
  await expect(signUps.getByRole("cell", { name: "0", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "7 dias" })).toHaveAttribute("aria-current", "true");
  await shot(page, "overview");
  await checkAccessibility(page);

  await page
    .getByRole("navigation", { name: "Painel administrativo" })
    .getByRole("link", { name: "Alunos" })
    .click();
  await page.getByLabel("Nome ou e-mail").fill(studentEmail);
  await page.getByRole("button", { name: "Aplicar" }).click();
  await expect(page.getByRole("status")).toHaveText("1 aluno encontrado");
  await shot(page, "students");
  await checkAccessibility(page);

  await page.getByRole("link", { name: "Ada Lovelace" }).click();
  await expect(page.getByRole("heading", { name: "Ada Lovelace", level: 1 })).toBeVisible();
  await expect(page.getByText(studentEmail)).toBeVisible();
  await expect(
    page.getByRole("term").filter({ hasText: "Aulas assistidas" }).locator(".."),
  ).toContainText("1");
  await expect(page.getByRole("region", { name: "Disciplinas" })).toContainText(
    "Geometria Analítica",
  );
  await shot(page, "student");
  await checkAccessibility(page);
});

test("anyone else gets a page not found", async ({ page }) => {
  expect((await page.goto("/admin"))!.url()).toContain("/entrar");

  await signInConfirmed(page, uniqueEmail());
  await expect(page.getByRole("link", { name: "Abrir o painel administrativo" })).toHaveCount(0);
  for (const path of ["/admin", "/admin/alunos", "/admin/alunos/x"]) {
    expect((await page.goto(path))!.status()).toBe(404);
  }
});
