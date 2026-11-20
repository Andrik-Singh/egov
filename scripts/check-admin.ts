import "dotenv/config";
import { db } from "../src/lib/db";
import { user } from "../src/lib/db/schema/auth-schema";
import { userRoles } from "../src/lib/db/schema/business-schema";
import { eq } from "drizzle-orm";

async function check() {
  const adminRoles = await db
    .select({ userId: userRoles.userId, role: userRoles.roles })
    .from(userRoles)
    .where(eq(userRoles.roles, "admin"));

  for (const ar of adminRoles) {
    const u = await db
      .select()
      .from(user)
      .where(eq(user.id, ar.userId))
      .limit(1);
    console.log("Admin user:", u[0]?.email, u[0]?.name);
  }
}

check()
  .catch(console.error)
  .finally(() => process.exit(0));
