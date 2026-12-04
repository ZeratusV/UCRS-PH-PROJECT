import { readFile } from "node:fs/promises";
import { join } from "node:path";
import pg from "pg";
import { supabaseCa } from "./supabase-ca.js";

// Postgres runs the whole file as one change, so setup either finishes or leaves nothing behind.
const readSchema = () => readFile(join(process.cwd(), "supabase", "schema.sql"), "utf8");

let ready;

// Registration needs both settings, so nobody can share details without a privacy contact.
// Supabase adds POSTGRES_URL when it's connected through Vercel.
export const privacyContact = () => process.env.PRIVACY_CONTACT_EMAIL?.trim() ?? "";
export const hasDatabase = () => Boolean(process.env.POSTGRES_URL);
export const registrationIsOpen = () => hasDatabase() && Boolean(privacyContact());

export function connectionSettings(databaseAddress) {
  const address = new URL(databaseAddress);
  // pg lets options in the address replace its security settings, so remove them all.
  address.search = "";
  const isLocal = ["localhost", "127.0.0.1"].includes(address.hostname);
  return {
    connectionString: address.href,
    // Online databases must use encryption and prove they are the right server. Never turn this check off.
    ssl: isLocal ? false : { rejectUnauthorized: true, ca: supabaseCa },
    max: 5,
    idleTimeoutMillis: 5000,
    connectionTimeoutMillis: 10000,
  };
}

// Connects on first use, so the site can build and show sample pages without a database.
async function connect() {
  if (!hasDatabase()) throw new Error("POSTGRES_URL is not set.");
  const pool = new pg.Pool(connectionSettings(process.env.POSTGRES_URL));
  // Without this, a dropped idle connection would crash the server.
  pool.on("error", (error) => console.error("Database connection lost:", error.message));
  try {
    // The schema's last index and its newest column. If both exist, setup finished. The file only adds what's missing.
    const { rows } = await pool.query(
      `SELECT to_regclass('ph_ucrs.disputes_one_open') IS NOT NULL AND EXISTS (
         SELECT 1 FROM information_schema.columns
         WHERE table_schema = 'ph_ucrs' AND table_name = 'consents' AND column_name = 'shared'
       ) AS exists`,
    );
    if (!rows[0].exists) await pool.query(await readSchema());
    return pool;
  } catch (error) {
    await pool.end();
    throw error;
  }
}

function getPool() {
  ready ??= connect().catch((error) => {
    ready = undefined; // try again on the next request
    throw error;
  });
  return ready;
}

// Returns the rows. To see if a change worked, add RETURNING and check for a row. Values always go in separately.
export async function query(sql, values) {
  return (await (await getPool()).query(sql, values)).rows;
}

// Saves every change in the work, or none of them.
export async function transaction(work) {
  const client = await (await getPool()).connect();
  let broken;
  try {
    await client.query("BEGIN");
    await work((sql, values) => client.query(sql, values));
    await client.query("COMMIT");
  } catch (error) {
    // If undoing the changes fails, close this connection instead of reusing it.
    await client.query("ROLLBACK").catch((failure) => {
      broken = failure;
    });
    throw error;
  } finally {
    client.release(broken);
  }
}
