import { closeDb, counts, deleteQaAccounts } from "./db.mjs";

// Removes test accounts left by an earlier run, then again when this run ends. Real data is never touched.
export default async function setup() {
  const stale = await deleteQaAccounts();
  if (stale) console.log(`Removed ${stale} test account(s) from an earlier run.`);
  const before = await counts();
  console.log("Database before:", JSON.stringify(before));
  return async () => {
    const removed = await deleteQaAccounts();
    const after = await counts();
    console.log(`Removed ${removed} test account(s). Database after:`, JSON.stringify(after));
    if (JSON.stringify(before) !== JSON.stringify(after)) console.log("WARNING: the database is not back to how it started.");
    await closeDb();
  };
}
