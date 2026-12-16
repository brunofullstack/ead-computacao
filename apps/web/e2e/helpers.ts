import { randomUUID } from "node:crypto";
import { expect, type APIRequestContext, type Page } from "@playwright/test";

const MAILPIT = "http://localhost:8025/api/v1";

export const password = "uma-senha-bem-longa";
export const uniqueEmail = () => `e2e-${randomUUID()}@example.com`;

/** Waits for an e-mail and returns the link it contains. */
export async function linkFromEmail(request: APIRequestContext, to: string, subject: string) {
  const query = encodeURIComponent(`to:"${to}" subject:"${subject}"`);
  let id = "";
  await expect(async () => {
    const response = await request.get(`${MAILPIT}/search?query=${query}`);
    const { messages } = await response.json();
    expect(messages).toHaveLength(1);
    id = messages[0].ID;
  }).toPass({ timeout: 10_000 });
  const { Text } = await (await request.get(`${MAILPIT}/message/${id}`)).json();
  return (Text as string).match(/https?:\/\/\S+/)![0];
}

export async function signUp(page: Page, email: string) {
  await page.goto("/cadastrar");
  await page.getByLabel("Nome").fill("Ada Lovelace");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(password);
  await page.getByLabel(/Li e aceito/).check();
  await page.getByLabel(/18 anos/).check();
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByRole("status")).toContainText("Enviamos um link");
}

export async function signIn(page: Page, email: string, secret = password) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(secret);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
}

/** Rate limits count per IP address, so each test uses its own. */
export function randomIp() {
  const part = () => Math.floor(Math.random() * 254) + 1;
  return `10.${part()}.${part()}.${part()}`;
}
