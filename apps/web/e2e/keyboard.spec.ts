import { expect, test } from "@playwright/test";

test("the skip link goes straight to the content", async ({ page }) => {
  await page.goto("/grade");
  await expect(page.getByRole("button", { name: "Entendi" })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Pular para o conteúdo" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

test("focus is never lost when the focused control disappears", async ({ page }) => {
  await page.route("https://www.youtube-nocookie.com/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<p>player</p>" }),
  );
  await page.goto("/disciplinas/geometria-analitica");
  await page.getByRole("button", { name: "Entendi" }).press("Enter");
  await expect(page.getByRole("main")).toBeFocused();

  await page.getByRole("link", { name: "Primeira aula" }).press("Enter");
  await page.getByRole("button", { name: "Reproduzir vídeo" }).press("Enter");
  await expect(page.locator("iframe")).toBeFocused();
});

test("the map highlights connections on keyboard focus", async ({ page }) => {
  await page.goto("/mapa");
  const map = page.getByRole("region", { name: "Mapa de dependências" });
  await expect(map.locator("path.stroke-brand")).toHaveCount(0);
  await map.getByRole("link", { name: /Inteligência Artificial/ }).focus();
  await expect(map.locator("path.stroke-brand")).toHaveCount(3);
});

test("login errors are announced", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill("ninguem@example.com");
  await page.getByLabel("Senha").fill("senha-que-nao-existe");
  await page.getByLabel("Senha").press("Enter");
  await expect(page.getByRole("alert").filter({ hasText: "incorretos" })).toBeVisible();
});
