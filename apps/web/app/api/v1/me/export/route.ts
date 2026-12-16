import { exportProgress, listConsents } from "@ead/db";
import { account, session as sessionTable } from "@ead/db/schema";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";

// Available without the current consents: access to one's own data does not depend on them.
export async function GET() {
  const current = await getSession();
  if (!current) return Response.json({ error: "unauthorized" }, { status: 401 });

  const db = getDb();
  const { user } = current;
  const [consents, progress, loginMethods, sessions] = await Promise.all([
    listConsents(db, user.id),
    exportProgress(db, user.id),
    db
      .select({ provider: account.providerId, createdAt: account.createdAt })
      .from(account)
      .where(eq(account.userId, user.id)),
    db
      .select({
        createdAt: sessionTable.createdAt,
        expiresAt: sessionTable.expiresAt,
        ipAddress: sessionTable.ipAddress,
        userAgent: sessionTable.userAgent,
      })
      .from(sessionTable)
      .where(eq(sessionTable.userId, user.id)),
  ]);

  return Response.json(
    { exportedAt: new Date(), user, consents, progress, loginMethods, sessions },
    {
      headers: {
        "Content-Disposition": 'attachment; filename="meus-dados.json"',
        "Cache-Control": "no-store",
      },
    },
  );
}
