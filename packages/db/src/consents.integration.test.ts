import { eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import { listConsents, recordConsents } from "./index";
import { user } from "./schema";
import { describeWithDb } from "./test-db";

describeWithDb("consents", (getDb) => {
  const id = "student";

  beforeEach(async () => {
    await getDb().delete(user);
    await getDb().insert(user).values({ id, name: "Ada", email: "ada@example.com" });
  });

  it("records a version once and keeps the first acceptance date", async () => {
    await recordConsents(getDb(), id, [{ document: "terms", version: "1" }]);
    const [first] = await listConsents(getDb(), id);
    await recordConsents(getDb(), id, [{ document: "terms", version: "1" }]);
    expect(await listConsents(getDb(), id)).toEqual([first]);
  });

  it("erases consents together with the user", async () => {
    await recordConsents(getDb(), id, [{ document: "terms", version: "1" }]);
    await getDb().delete(user).where(eq(user.id, id));
    expect(await listConsents(getDb(), id)).toEqual([]);
  });
});
