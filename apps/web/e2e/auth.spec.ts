import { createDb } from "@ead/db";
import { consent, user } from "@ead/db/schema";
import { expect, test } from "@playwright/test";
import { eq } from "drizzle-orm";
import { linkFromEmail, password, randomIp, signIn, signUp, uniqueEmail } from "./helpers";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders({ "x-forwarded-for": randomIp() }));

test("sign-in is refused until the e-mail is confirmed", async ({ page }) => {
  const email = uniqueEmail();
  await signUp(page, email);

  await signIn(page, email);
  await expect(page.getByRole("alert").filter({ hasText: "Confirme seu e-mail" })).toBeVisible();
});

test("confirmed user can export data and delete the account", async ({ page, request }) => {
  const email = uniqueEmail();
  await signUp(page, email);
  await page.goto(await linkFromEmail(request, email, "Confirme seu e-mail"));
  await expect(page.getByRole("status")).toContainText("E-mail confirmado");

  await signIn(page, email);
  await expect(page.getByRole("heading", { name: "Minha conta" })).toBeVisible();

  const data = await (await page.request.get("/api/v1/me/export")).json();
  expect(data.user.email).toBe(email);
  expect(data.consents).toHaveLength(3);
  expect(JSON.stringify(data)).not.toMatch(/password|token/i);

  await page.getByRole("button", { name: "Excluir minha conta" }).click();
  await page.goto(await linkFromEmail(request, email, "Confirme a exclusão"));
  await expect(page.getByRole("status")).toContainText("foram excluídos");

  await signIn(page, email);
  await expect(page.getByText("E-mail ou senha incorretos.")).toBeVisible();
});

test("password can be reset by e-mail", async ({ page, request }) => {
  const email = uniqueEmail();
  await signUp(page, email);
  await page.goto(await linkFromEmail(request, email, "Confirme seu e-mail"));

  await page.goto("/recuperar-senha");
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Enviar link" }).click();
  await page.goto(await linkFromEmail(request, email, "Redefinir senha"));
  await page.getByLabel("Nova senha").fill("outra-senha-bem-longa");
  await page.getByRole("button", { name: "Salvar nova senha" }).click();
  await expect(page.getByRole("status")).toContainText("Senha alterada");

  await signIn(page, email, "outra-senha-bem-longa");
  await expect(page.getByRole("heading", { name: "Minha conta" })).toBeVisible();
});

test("user without current consents must accept before continuing", async ({ page, request }) => {
  const email = uniqueEmail();
  await signUp(page, email);
  await page.goto(await linkFromEmail(request, email, "Confirme seu e-mail"));

  const db = createDb(process.env.TEST_DATABASE_URL!);
  const [row] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
  await db.delete(consent).where(eq(consent.userId, row!.id));
  await db.$client.end();

  await signIn(page, email);
  await expect(page).toHaveURL("/aceite");
  await page.goto("/conta");
  await expect(page).toHaveURL("/aceite");

  await page.getByLabel(/Li e aceito/).check();
  await page.getByLabel(/18 anos/).check();
  await page.getByRole("button", { name: "Aceitar e continuar" }).click();
  await expect(page.getByRole("heading", { name: "Minha conta" })).toBeVisible();
});

test("the server refuses a sign-up without consent", async ({ request, baseURL }) => {
  const response = await request.post("/api/auth/sign-up/email", {
    headers: { origin: baseURL!, "x-forwarded-for": randomIp() },
    data: { name: "Ada", email: uniqueEmail(), password, acceptTerms: true },
  });
  expect(response.status()).toBe(400);
  expect((await response.json()).message).toContain("18 anos");
});

test("signing up twice does not reveal that the account exists", async ({ page, request }) => {
  const email = uniqueEmail();
  await signUp(page, email);
  await signUp(page, email);
  await linkFromEmail(request, email, "Você já tem uma conta");
});

test("account page and data export require a session", async ({ page }) => {
  await page.goto("/conta");
  await expect(page).toHaveURL("/entrar");
  expect((await page.request.get("/api/v1/me/export")).status()).toBe(401);
});
