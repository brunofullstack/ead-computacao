import "server-only";
import { z } from "zod";

// Empty strings come from unfilled lines in .env
const optional = z
  .string()
  .optional()
  .transform((v) => v || undefined);

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  BETTER_AUTH_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  SMTP_URL: z.string().min(1),
  MAIL_FROM: z.string().min(1),
  GOOGLE_CLIENT_ID: optional,
  GOOGLE_CLIENT_SECRET: optional,
  GITHUB_CLIENT_ID: optional,
  GITHUB_CLIENT_SECRET: optional,
  // Comma-separated e-mails allowed to open /admin
  ADMIN_EMAILS: z
    .string()
    .optional()
    .transform((v) =>
      (v ?? "")
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean),
    ),
});

let env: z.infer<typeof schema> | undefined;

/** Read on first use, so that `next build` does not need runtime secrets. */
export function getEnv() {
  return (env ??= schema.parse(process.env));
}
