import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = [
  "/",
  "/grade",
  "/mapa",
  "/disciplinas/geometria-analitica",
  "/disciplinas/calculo-i",
  "/especializacoes",
  "/especializacoes/cybersecurity",
  "/recursos",
  "/apoie",
  "/entrar",
  "/cadastrar",
  "/recuperar-senha",
  "/redefinir-senha?token=x",
  "/privacidade",
  "/termos",
  "/licencas",
];

test("a lesson page meets WCAG AA", async ({ page }) => {
  await page.goto("/disciplinas/geometria-analitica");
  await page.getByRole("link", { name: "Primeira aula" }).click();
  await expect(page.getByRole("button", { name: "Reproduzir vídeo" })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
});

for (const path of pages) {
  test(`${path} meets WCAG AA, fits the screen and credits the source`, async ({ page }) => {
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations).toEqual([]);

    // 320 px is what WCAG asks for, the same as 400% zoom on a 1280 px screen.
    await page.setViewportSize({ width: 320, height: 640 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    await expect(page.getByRole("contentinfo")).toContainText("Universidade Brasileira Livre");
  });
}
