import pg from "pg";
import { connectionSettings } from "../lib/db.js";

try {
  process.loadEnvFile(".env.local");
} catch {
  // The variables may already be set.
}

let pool;
export const sql = async (text, params) => {
  pool ??= new pg.Pool(connectionSettings(process.env.POSTGRES_URL));
  return (await pool.query(text, params)).rows;
};
export const closeDb = () => pool?.end();

// Deletes test accounts and everything they own, the same way the site's own delete does.
// Only emails that start with "qa-" and end with "@example.com" are touched, so real accounts are safe.
export async function deleteQaAccounts() {
  const users = await sql("SELECT id FROM ph_ucrs.users WHERE email LIKE 'qa-%@example.com'");
  for (const { id } of users) {
    const client = await (pool ??= new pg.Pool(connectionSettings(process.env.POSTGRES_URL))).connect();
    try {
      await client.query("BEGIN");
      await client.query("UPDATE ph_ucrs.disputes SET status = 'closed', resolved_at = now() WHERE institution_id = $1 AND status = 'open'", [id]);
      await client.query("DELETE FROM ph_ucrs.record_changes WHERE msme_id = $1", [id]);
      await client.query("DELETE FROM ph_ucrs.disputes WHERE msme_id = $1", [id]);
      await client.query("DELETE FROM ph_ucrs.transactions WHERE msme_id = $1", [id]);
      await client.query("DELETE FROM ph_ucrs.repayments WHERE loan_id IN (SELECT id FROM ph_ucrs.loans WHERE msme_id = $1)", [id]);
      await client.query("DELETE FROM ph_ucrs.loans WHERE msme_id = $1", [id]);
      await client.query("DELETE FROM ph_ucrs.profile_views WHERE msme_id = $1", [id]);
      await client.query("DELETE FROM ph_ucrs.consents WHERE msme_id = $1 OR institution_id = $1", [id]);
      await client.query("DELETE FROM ph_ucrs.sessions WHERE user_id = $1", [id]);
      await client.query("DELETE FROM ph_ucrs.msmes WHERE user_id = $1", [id]);
      await client.query("DELETE FROM ph_ucrs.institutions WHERE user_id = $1", [id]);
      await client.query("DELETE FROM ph_ucrs.users WHERE id = $1", [id]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
  return users.length;
}

export const counts = () =>
  sql(`SELECT (SELECT count(*) FROM ph_ucrs.users)::int users, (SELECT count(*) FROM ph_ucrs.msmes)::int msmes,
              (SELECT count(*) FROM ph_ucrs.institutions)::int institutions, (SELECT count(*) FROM ph_ucrs.consents)::int consents,
              (SELECT count(*) FROM ph_ucrs.loans)::int loans, (SELECT count(*) FROM ph_ucrs.repayments)::int repayments,
              (SELECT count(*) FROM ph_ucrs.transactions)::int transactions, (SELECT count(*) FROM ph_ucrs.disputes)::int disputes,
              (SELECT count(*) FROM ph_ucrs.profile_views)::int views, (SELECT count(*) FROM ph_ucrs.record_changes)::int changes`).then((r) => r[0]);
