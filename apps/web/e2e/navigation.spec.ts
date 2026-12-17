import { expect, test } from "@playwright/test";
import { linkFromEmail, randomIp, signIn, signUp, uniqueEmail } from "./helpers";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders({ "x-forwarded-for": randomIp() }));

test("visitors are offered to sign in, and small screens get a bottom navigation", async ({
  page,
}) => {
  await page.goto("/grade");
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "Entrar" })).toBeVisible();
  const shortcuts = page.getByRole("navigation", { name: "Atalhos" });
  await expect(shortcuts).toBeHidden();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(shortcuts).toBeVisible();
  await expect(shortcuts.getByRole("link", { name: "Grade" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await shortcuts.getByRole("link", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
});

test("students find their account in the header menu and resume from anywhere", async ({
  page,
  request,
}) => {
  const email = uniqueEmail();
  await signUp(page, email);
  await page.goto(await linkFromEmail(request, email, "Confirme seu e-mail"));
  await signIn(page, email);
  await expect(page.getByRole("heading", { name: "Minha conta" })).toBeVisible();

  // The header changes as soon as the student signs in
  const menu = page.getByRole("button", { name: "Menu da conta de Ada" });
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await menu.click();
  await expect(page.getByRole("banner").getByText("Ada Lovelace", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Painel administrativo" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(menu).toBeFocused();

  // Nothing started yet: "continue" opens the first discipline that can be started
  await page.goto("/continuar");
  await expect(page).toHaveURL(/\/disciplinas\/[\w-]+$/);
  await page.goto("/disciplinas/geometria-analitica");
  await page.getByRole("link", { name: "Primeira aula" }).click();
  await page.getByRole("button", { name: "Marcar como concluída" }).click();
  await expect(page.getByRole("status")).toContainText("Aula concluída");
  await page.goto("/continuar");
  await expect(page.getByRole("heading", { name: "Segunda aula" })).toBeVisible();

  await menu.click();
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page.getByRole("banner").getByRole("link", { name: "Entrar" })).toBeVisible();
  await page.goto("/continuar");
  await expect(page).toHaveURL(/\/entrar$/);
});
