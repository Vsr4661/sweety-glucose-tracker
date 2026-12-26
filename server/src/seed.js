import { createPool } from "./db.js";
import { seedDemo } from "./demo-data.js";
const db = createPool();
try {
  const { email, password } = await seedDemo(db);
  console.log("Demo account: " + email + " / " + password);
} finally {
  await db.end();
}
