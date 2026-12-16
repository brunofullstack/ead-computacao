import { expect, test } from "@playwright/test";

test("public pages describe themselves to search engines and social networks", async ({
  page,
  baseURL,
}) => {
  await page.goto("/disciplinas/calculo-i?utm_source=x");
  await expect(page).toHaveTitle(/^Cálculo I \|/);
  const content = (selector: string) => page.locator(selector).getAttribute("content");
  expect(await content('meta[name="description"]')).toContain("Cálculo I");
  expect(await content('meta[property="og:title"]')).toContain("Cálculo I");
  expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toBe(
    `${baseURL}/disciplinas/calculo-i`,
  );
  const image = await page.request.get((await content('meta[property="og:image"]'))!);
  expect(image.headers()["content-type"]).toBe("image/png");
});

test("the sitemap lists pages that exist", async ({ request, baseURL }) => {
  expect(await (await request.get("/robots.txt")).text()).toContain(`${baseURL}/sitemap.xml`);
  const xml = await (await request.get("/sitemap.xml")).text();
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]!);
  expect(urls).toHaveLength(8 + 35 + 6);
  for (const url of urls) expect((await request.get(url)).status(), url).toBe(200);
});

test("account pages stay out of search results", async ({ page }) => {
  await page.goto("/entrar");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});
