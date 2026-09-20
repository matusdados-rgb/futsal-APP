import { db } from "./src/db/index.ts";
import { players } from "./src/db/schema.ts";

async function check() {
  try {
    const allPlayers = await db.select().from(players);
    console.log(JSON.stringify(allPlayers, null, 2));
  } catch (error) {
    console.error("Error:", error);
  }
  process.exit();
}
check();
