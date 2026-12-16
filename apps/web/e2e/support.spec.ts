import { expect, test } from "@playwright/test";
import { pixCode } from "../lib/pix";

test("a visitor finds the donation page and copies the Pix code", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.getByRole("link", { name: "Fazer uma doação" }).click();
  await expect(page.getByRole("img", { name: /QR Code/ })).toBeVisible();

  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  await page.getByRole("button", { name: "Copiar código Pix" }).click();
  await expect(page.getByText("Código Pix copiado.")).toBeVisible();
  expect(await clipboard()).toBe(pixCode);

  await page.getByRole("button", { name: "Copiar chave" }).click();
  await expect(page.getByText("Chave Pix copiada.")).toBeVisible();
  expect(await clipboard()).toBe("69493115000161");
});
