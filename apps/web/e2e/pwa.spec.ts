import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

test("the app can be installed", async ({ page }) => {
  await page.goto("/");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifest = await (await page.request.get(href!)).json();
  expect(manifest).toMatchObject({ name: "Computação Livre", display: "standalone" });
  for (const { src } of manifest.icons) {
    const icon = await page.request.get(src);
    expect(icon.headers()["content-type"], src).toBe("image/png");
  }
  const session = await page.context().newCDPSession(page);
  const { installabilityErrors } = await session.send("Page.getInstallabilityErrors");
  // Test windows are incognito, where Chrome never installs apps.
  expect(installabilityErrors.filter((e) => e.errorId !== "in-incognito")).toEqual([]);
});

/** Resolves when the service worker controls the page. */
async function controlled(page: Page) {
  await page.evaluate(async () => {
    if (!navigator.serviceWorker.controller)
      await new Promise((resolve) =>
        navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true }),
      );
  });
}

test("links that work only once are requested only once", async ({ page }) => {
  await page.goto("/");
  await controlled(page);
  const preload = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    return (await registration.navigationPreload.getState()).enabled;
  });
  expect(preload).toBe(false);
});

test("without a connection a notice is shown, and nothing personal is stored", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await controlled(page);
  await page.goto("/grade");

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Você está sem conexão");
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }

  await context.setOffline(false); // the page reloads by itself
  await expect(page.getByRole("heading", { level: 1 })).not.toHaveText("Você está sem conexão");
  await expect(page).toHaveURL(/grade$/);

  // Links inside the app end up in the same notice.
  await context.setOffline(true);
  await page.getByRole("link", { name: "Recursos" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Você está sem conexão");

  const stored = await page.evaluate(async () => {
    const names = await caches.keys();
    const requests = await Promise.all(names.map(async (n) => (await caches.open(n)).keys()));
    return requests.flat().map((r) => new URL(r.url).pathname);
  });
  expect(stored).toEqual(["/offline.html"]);
});
