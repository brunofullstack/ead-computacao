import { expect, test } from "@playwright/test";

test("a free book opens inside the page, only when asked", async ({ page }) => {
  const requests: string[] = [];
  await page.route("https://penseallen.github.io/**", (route) => {
    requests.push(route.request().url());
    return route.fulfill({ contentType: "text/html; charset=utf-8", body: "<p>capítulo 1</p>" });
  });
  // The slug comes from the discipline's name in the curriculum.
  await page.goto("/disciplinas/introducao-a-ciencia-da-computacao-com-python-i");
  const free = page.getByRole("listitem").filter({ hasText: "Pense em Python: Pense como" });
  await expect(free.getByText("Gratuito", { exact: true })).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(requests).toEqual([]);

  await free.getByRole("button", { name: "Ler aqui" }).click();
  await expect(page.frameLocator("iframe").getByText("capítulo 1")).toBeVisible();
  await free.getByRole("button", { name: "Fechar o livro" }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
});

test("books that are not free show only their details", async ({ page }) => {
  await page.goto("/disciplinas/calculo-i");
  const book = page.getByRole("listitem").filter({ hasText: "Cálculo: Volume I" });
  await expect(book.getByText("ISBN 9786555584011")).toBeVisible();
  const cover = book.locator("img");
  await cover.scrollIntoViewIfNeeded();
  await expect
    .poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  await expect(book.getByRole("button")).toHaveCount(0);
  await expect(book.getByRole("link")).toHaveCount(0);
});

test("a book kept on this site can be framed by it, and only by it", async ({ page }) => {
  await page.goto("/disciplinas/programacao-funcional-em-haskell");
  const book = page.getByRole("listitem").filter({ hasText: "Structure and Interpretation" });
  await book.getByRole("button", { name: "Ler aqui" }).click();
  await expect(page.locator("iframe")).toHaveAttribute("src", "/livros/sicp.pdf");
  const response = await page.request.get("/livros/sicp.pdf");
  expect(response.headers()["content-type"]).toBe("application/pdf");
  expect(response.headers()["content-security-policy"]).toBe("frame-ancestors 'self'");
  expect(response.headers()["x-content-type-options"]).toBe("nosniff");
});
