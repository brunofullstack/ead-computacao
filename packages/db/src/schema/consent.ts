import { pgEnum, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const consentDocument = pgEnum("consent_document", [
  "privacy",
  "terms",
  "adult_declaration",
]);

/** Append-only record of what each user accepted, and when. */
export const consent = pgTable(
  "consent",
  {
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    document: consentDocument().notNull(),
    version: text().notNull(),
    acceptedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.document, t.version] })],
);
