import { eq } from "drizzle-orm";
import type { Db } from "./client";
import { consent } from "./schema";

type NewConsent = Pick<typeof consent.$inferInsert, "document" | "version">;

export function listConsents(db: Db, userId: string) {
  return db
    .select({
      document: consent.document,
      version: consent.version,
      acceptedAt: consent.acceptedAt,
    })
    .from(consent)
    .where(eq(consent.userId, userId));
}

/** Keeps the original acceptance date when the same version is accepted twice. */
export async function recordConsents(db: Db, userId: string, accepted: NewConsent[]) {
  if (accepted.length === 0) return;
  await db
    .insert(consent)
    .values(accepted.map((c) => ({ ...c, userId })))
    .onConflictDoNothing();
}
