import { createDb } from "@ead/db";
import { expect, test, type Page } from "@playwright/test";
import { linkFromEmail, randomIp, signIn, signUp, uniqueEmail } from "./helpers";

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

/** A stand-in for the embedded player: reports 2:05 of 10 min, then the end when asked to. */
function fakePlayer(ends: () => boolean) {
  const send = (message: object) =>
    `parent.postMessage(${JSON.stringify(JSON.stringify(message))}, "*");`;
  return `<p>player</p><script>
    addEventListener("message", (e) => {
      if (JSON.parse(e.data).event !== "listening") return;
      ${send({ event: "infoDelivery", info: { currentTime: 125.4, duration: 600, playerState: 1 } })}
      ${ends() ? send({ event: "onStateChange", info: 0 }) : ""}
    });
  </script>`;
}

test("the player resumes where the student stopped and offers to finish", async ({
  page,
  request,
}) => {
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": randomIp() });
  let ends = false;
  await page.route("https://www.youtube-nocookie.com/**", (route) =>
    route.fulfill({ contentType: "text/html", body: fakePlayer(() => ends) }),
  );
  const email = uniqueEmail();
  await signUp(page, email);
  await page.goto(await linkFromEmail(request, email, "Confirme seu e-mail"));
  await signIn(page, email);
  await expect(page.getByRole("heading", { name: "Minha conta" })).toBeVisible();

  await page.goto("/disciplinas/geometria-analitica");
  await page.getByRole("link", { name: "Primeira aula" }).click();
  await page.getByRole("button", { name: "Reproduzir vídeo" }).click();
  await expect(page.locator("iframe")).not.toHaveAttribute("src", /start=/);
  await expect(page.locator("iframe")).toHaveAttribute("src", /enablejsapi=1/);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("video-positions")))
    .toContain('"seconds":125');

  // Back to the lesson: it resumes, and can start over
  await page.reload();
  await page.getByRole("button", { name: "Reproduzir vídeo" }).click();
  await expect(page.locator("iframe")).toHaveAttribute("src", /start=125/);
  await expect(page.getByText("Continuando de 2:05")).toBeVisible();
  await page.getByRole("button", { name: "Começar do início" }).click();
  await expect(page.locator("iframe")).not.toHaveAttribute("src", /start=/);
  await expect(page.locator("iframe")).toBeFocused();

  // At the end, one click completes the lesson and opens the next one
  ends = true;
  await page.reload();
  await page.getByRole("button", { name: "Reproduzir vídeo" }).click();
  await expect(page.getByRole("status").getByText("Você chegou ao fim do vídeo.")).toBeVisible();
  await page.getByRole("button", { name: "Concluir e ir para a próxima aula" }).click();
  await expect(page.getByRole("heading", { name: "Segunda aula" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("button", { name: "Desmarcar conclusão" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("video-positions"))).toBe("{}");
});

test("before the lessons are synced, the discipline's playlist plays in the page", async ({
  page,
}) => {
  // Hides the lessons of one discipline, as if they had never been synced.
  const db = createDb(process.env.TEST_DATABASE_URL!);
  const setStatus = (status: string) =>
    db.$client.query(
      `update lesson set status = $1
       where discipline_id = (select id from discipline where slug = 'circuitos-digitais')`,
      [status],
    );
  await setStatus("unavailable");
  try {
    const external = await watchExternal(page);
    await page.goto("/disciplinas/circuitos-digitais");
    await expect(page.getByText("ainda não foram carregadas")).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(external).toEqual([]);

    await page.getByRole("button", { name: "Reproduzir vídeo" }).click();
    await expect(page.locator("iframe")).toHaveAttribute(
      "src",
      /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]+\?list=[\w-]+&autoplay=1/,
    );
    await expect(page.locator("iframe")).toBeFocused();
  } finally {
    await setStatus("available");
    await db.$client.end();
  }
});
