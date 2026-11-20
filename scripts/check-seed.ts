import "dotenv/config";
import { db } from "../src/lib/db";
import {
  crops,
  diseases,
  districts,
  municipalities,
  userRoles,
} from "../src/lib/db/schema/business-schema";

async function check() {
  const c = await db.select().from(crops);
  const d = await db.select().from(diseases);
  const di = await db.select().from(districts);
  const m = await db.select().from(municipalities);
  const r = await db.select().from(userRoles);
  console.log("Crops:", c.length);
  console.log("Diseases:", d.length);
  console.log("Districts:", di.length);
  console.log("Municipalities:", m.length);
  console.log("User roles:", r.length);
}

check()
  .catch(console.error)
  .finally(() => process.exit(0));
