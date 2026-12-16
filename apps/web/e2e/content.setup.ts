import { createDb } from "@ead/db";
import { syncLessons } from "@ead/db/content";
import { test as setup } from "@playwright/test";

const lesson = (id: string, title: string, embeddable = true) => ({
  id,
  title,
  channel: "Canal de Teste",
  durationSeconds: 600,
  license: "youtube",
  embeddable,
});

setup("load fictitious lessons", async () => {
  const db = createDb(process.env.TEST_DATABASE_URL!);
  const { failed } = await syncLessons(
    db,
    async () => [lesson("fake-1", "Primeira aula"), lesson("fake-2", "Segunda aula", false)],
    { "geometria-analitica": { institution: "Universidade de Teste" } },
  );
  await db.$client.end();
  if (failed.length > 0) throw new Error("Could not load lessons", { cause: failed });
});
