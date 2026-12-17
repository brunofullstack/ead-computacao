import "server-only";
import { missingConsents } from "@ead/core";
import { listConsents } from "@ead/db";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "./auth";
import { getDb } from "./db";
import { getEnv } from "./env";

export const getSession = cache(async () => {
  // Must come first: it makes the page dynamic before any secret is read during the build.
  const requestHeaders = await headers();
  return getAuth().api.getSession({ headers: requestHeaders });
});

/** Signed-in user, whether or not the current documents were accepted. */
export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/entrar");
  return session;
}

export async function hasPendingConsents(userId: string) {
  return missingConsents(await listConsents(getDb(), userId)).length > 0;
}

/** Signed-in user who accepted the current documents. Use this by default. */
export async function requireUser() {
  const { user } = await requireSession();
  if (await hasPendingConsents(user.id)) redirect("/aceite");
  return user;
}

/** User of a public page, or null for visitors. Pending consents still come first. */
export async function getViewer() {
  return (await getSession()) ? requireUser() : null;
}

export function isAdmin(user: { email: string; emailVerified: boolean }) {
  return user.emailVerified && getEnv().ADMIN_EMAILS.includes(user.email.toLowerCase());
}

/** Admin user; anyone else gets a 404, so the page does not reveal that it exists. */
export async function requireAdmin() {
  const user = await requireUser();
  if (!isAdmin(user)) notFound();
  return user;
}
