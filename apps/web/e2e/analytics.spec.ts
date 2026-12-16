import { expect, test } from "@playwright/test";

test("Google's tag loads, except where the address has a secret", async ({ page }) => {
  const requests: string[] = [];
  await page.route("https://www.googletagmanager.com/**", (route) => {
    requests.push(route.request().url());
    return route.fulfill({ contentType: "text/javascript", body: "window.tagRan = true" });
  });

  await page.goto("/redefinir-senha?token=x");
  await page.waitForLoadState("networkidle");
  expect(requests).toEqual([]);

  await page.goto("/");
  // Also proves that the Content-Security-Policy lets it run.
  await page.waitForFunction(() => "tagRan" in window);
  expect(requests).toEqual(["https://www.googletagmanager.com/gtm.js?id=GTM-K34JNJ3V"]);
});
