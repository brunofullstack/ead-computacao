import { expect, test, type Page } from "@playwright/test";

/** Records requests that leave the site and answers the YouTube player with a stub. */
async function watchExternal(page: Page) {
  const external: string[] = [];
  page.on("request", (r) => {
    const { hostname } = new URL(r.url());
    if (hostname !== "localhost" && hostname !== "www.googletagmanager.com") external.push(r.url());
  });
  await page.route("https://www.youtube-nocookie.com/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<p>player</p>" }),
  );
  return external;
}

test("a course playlist plays inside the page", async ({ page }) => {
  const external = await watchExternal(page);
  await page.goto("/recursos");
  await page.waitForLoadState("networkidle");
  expect(external).toEqual([]);

  const open = page.getByRole("button", { name: "Assistir aqui" }).first();
  await open.click();
  await expect(page.frameLocator("iframe").getByText("player")).toBeVisible();
  await expect(page.locator("iframe")).toHaveAttribute(
    "src",
    /^https:\/\/www\.youtube-nocookie\.com\/embed\/videoseries\?list=[\w-]+&autoplay=1/,
  );
  await page.getByRole("button", { name: "Fechar o vídeo" }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
});

test("videos load without asking only after the visitor chooses so", async ({ page }) => {
  const external = await watchExternal(page);
  await page.goto("/disciplinas/geometria-analitica");
  await page.getByRole("link", { name: "Primeira aula" }).click();
  await expect(page.getByRole("heading", { name: "Primeira aula" })).toBeVisible();
  const lesson = page.url();

  await page.getByLabel("Carregar os vídeos sem perguntar neste navegador").check();
  await page.getByRole("button", { name: "Reproduzir vídeo" }).click();
  await expect(page.locator("iframe")).toBeVisible();

  // Next visit: the player is there without a click, and does not start by itself
  await page.reload();
  await expect(page.locator("iframe")).toHaveAttribute("src", /autoplay=0/);

  await page.goto("/privacidade");
  await page.getByRole("button", { name: "Perguntar antes de carregar" }).click();
  await expect(page.getByText("só carregam depois que você pede")).toBeVisible();

  external.length = 0;
  await page.goto(lesson);
  await expect(page.getByRole("button", { name: "Reproduzir vídeo" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(external).toEqual([]);
});
