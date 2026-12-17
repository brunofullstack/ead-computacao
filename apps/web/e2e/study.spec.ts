import { expect, test } from "@playwright/test";
import { linkFromEmail, randomIp, signIn, signUp, uniqueEmail } from "./helpers";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders({ "x-forwarded-for": randomIp() }));

test("student finishes a discipline and opens the next one", async ({ page, request }) => {
  const email = uniqueEmail();
  await signUp(page, email);
  await page.goto(await linkFromEmail(request, email, "Confirme seu e-mail"));
  await signIn(page, email);
  await expect(page.getByRole("heading", { name: "Minha conta" })).toBeVisible();

  // Locked until the prerequisite is done
  await page.goto("/disciplinas/calculo-i");
  await expect(page.getByText("Disciplina bloqueada.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Primeira aula" })).toHaveCount(0);

  await page.goto("/disciplinas/geometria-analitica");
  await page.getByRole("link", { name: "Primeira aula" }).click();
  await page.getByRole("button", { name: "Marcar como concluída" }).click();
  await expect(page.getByRole("status")).toContainText("Aula concluída");
  await expect(page.getByText("1 de 2 aulas (50%)")).toBeVisible();

  // The lesson list marks the current and completed lessons; the next one is a click away
  const list = page.getByRole("navigation", { name: "Aulas da disciplina" });
  await expect(list.getByRole("link", { name: "Primeira aula (concluída)" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(list.getByText("1 de 2")).toBeVisible();
  await expect(page.getByRole("link", { name: "Continuar: Segunda aula" })).toBeVisible();

  // The home page offers to resume from the next lesson
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Continue de onde parou" })).toBeVisible();
  await page.getByRole("link", { name: "Segunda aula" }).click();
  await expect(page.getByRole("heading", { name: "Segunda aula" })).toBeVisible();
  await page.goBack();
  await page.goBack();

  // The second lesson cannot be embedded
  await page.getByRole("link", { name: "Próxima aula" }).click();
  await expect(page.getByRole("link", { name: /Assistir no YouTube/ })).toHaveAttribute(
    "href",
    "https://www.youtube.com/watch?v=fake-2",
  );
  await page.getByRole("button", { name: "Marcar como concluída" }).click();
  await expect(page.getByText("Você concluiu esta disciplina.")).toBeVisible();

  await page.goto("/disciplinas/calculo-i");
  await expect(page.getByText("Disciplina bloqueada.")).toHaveCount(0);
  await page.getByRole("button", { name: "Já domino este conteúdo" }).click();
  await expect(page.getByRole("button", { name: /Desfazer/ })).toBeVisible();

  await page.goto("/conta");
  await expect(page.getByText("1 de 35 disciplinas concluídas")).toBeVisible();
  // Nothing left to resume in the finished discipline: suggest the next ones
  await expect(page.getByRole("heading", { name: "Próximos passos" })).toBeVisible();
  const { progress } = await (await page.request.get("/api/v1/me/export")).json();
  expect(progress.lessons).toHaveLength(2);
  expect(progress.waivers).toMatchObject([{ discipline: "calculo-i" }]);
});

test("the video only loads from YouTube after the visitor asks", async ({ page }) => {
  const external: string[] = [];
  page.on("request", (r) => {
    const { hostname } = new URL(r.url());
    if (hostname !== "localhost" && hostname !== "www.googletagmanager.com") external.push(r.url());
  });
  await page.route("https://www.youtube-nocookie.com/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<p>player</p>" }),
  );

  await page.goto("/disciplinas/geometria-analitica");
  await page.getByRole("link", { name: "Primeira aula" }).click();
  await expect(page.getByText("Canal de Teste")).toBeVisible();
  await expect(page.getByText("Universidade de Teste")).toBeVisible();
  await expect(page.getByText("Licença padrão do YouTube")).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(external).toEqual([]);

  await page.getByRole("button", { name: "Reproduzir vídeo" }).click();
  await expect(page.frameLocator("iframe").getByText("player")).toBeVisible();
  expect(external).toEqual([
    expect.stringContaining("https://www.youtube-nocookie.com/embed/fake-1"),
  ]);
});

test("the API refuses changes from visitors and unknown content", async ({ request }) => {
  expect((await request.put("/api/v1/lessons/1/progress")).status()).toBe(401);
  expect((await request.put("/api/v1/disciplines/calculo-i/waiver")).status()).toBe(401);
  expect((await request.get("/api/v1/disciplines/nope")).status()).toBe(404);
  expect((await request.put("/api/v1/lessons/abc/progress")).status()).toBe(404);
  const { stages } = await (await request.get("/api/v1/curriculum")).json();
  expect(stages).toHaveLength(7);
});

test("the map links every discipline", async ({ page }) => {
  await page.goto("/mapa");
  const map = page.getByRole("region", { name: "Mapa de dependências" });
  await expect(map.getByRole("link")).toHaveCount(35);
  await map.getByRole("link", { name: /Compiladores/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Compiladores");
});

test("the privacy notice stays dismissed", async ({ page }) => {
  await page.goto("/");
  const notice = page.getByRole("region", { name: "Aviso de privacidade" });
  await notice.getByRole("button", { name: "Entendi" }).click();
  await expect(notice).toHaveCount(0);
  await page.goto("/grade");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(notice).toHaveCount(0);
});
