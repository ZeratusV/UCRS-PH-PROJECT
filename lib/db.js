import mysql from "mysql2/promise";

// Table names follow PLAN.md. All times are UTC.
// utf8mb4_bin compares exact characters, so similar emails such as jose@ and josé@ stay separate.
const OPTIONS = "DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin";
const TABLES = [
  `CREATE TABLE IF NOT EXISTS users (
    id CHAR(36) PRIMARY KEY,
    email VARCHAR(254) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('institution', 'msme', 'admin', 'regulator') NOT NULL,
    privacy_accepted_at DATETIME NOT NULL,
    created_at DATETIME NOT NULL
  ) ${OPTIONS}`,
  `CREATE TABLE IF NOT EXISTS institutions (
    user_id CHAR(36) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    type ENUM('fintech_ewallet', 'digital_lender', 'bank', 'gocc', 'other') NOT NULL,
    registration_no VARCHAR(40) NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  ) ${OPTIONS}`,
  `CREATE TABLE IF NOT EXISTS msmes (
    user_id CHAR(36) PRIMARY KEY,
    business_name VARCHAR(120) NOT NULL,
    owner_name VARCHAR(80) NOT NULL,
    industry VARCHAR(40) NOT NULL,
    id_type ENUM('dti', 'business_permit') NOT NULL,
    id_number VARCHAR(40) NOT NULL UNIQUE,
    size ENUM('micro', 'small', 'medium') NOT NULL,
    years_operating SMALLINT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  ) ${OPTIONS}`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash CHAR(64) PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    expires_at DATETIME NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  ) ${OPTIONS}`,
  `CREATE TABLE IF NOT EXISTS attempts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    attempt_key CHAR(64) NOT NULL,
    created_at DATETIME NOT NULL,
    INDEX attempts_key (attempt_key, created_at),
    INDEX attempts_created (created_at)
  ) ${OPTIONS}`,
  `CREATE TABLE IF NOT EXISTS transactions (
    id CHAR(36) PRIMARY KEY,
    msme_id CHAR(36) NOT NULL,
    transaction_date DATE NOT NULL,
    type ENUM('sales', 'other_income', 'inventory', 'rent', 'utilities', 'salaries', 'other_expense') NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    note VARCHAR(255) NOT NULL,
    created_at DATETIME NOT NULL,
    INDEX transactions_msme (msme_id, transaction_date),
    FOREIGN KEY (msme_id) REFERENCES msmes (user_id) ON DELETE CASCADE
  ) ${OPTIONS}`,
  // One row for each MSME and institution. A new request replaces one that has ended.
  `CREATE TABLE IF NOT EXISTS consents (
    msme_id CHAR(36) NOT NULL,
    institution_id CHAR(36) NOT NULL,
    status ENUM('requested', 'granted', 'declined', 'revoked') NOT NULL,
    requested_at DATETIME NOT NULL,
    granted_at DATETIME NULL,
    expires_at DATETIME NULL,
    revoked_at DATETIME NULL,
    PRIMARY KEY (msme_id, institution_id),
    FOREIGN KEY (msme_id) REFERENCES msmes (user_id) ON DELETE CASCADE,
    FOREIGN KEY (institution_id) REFERENCES institutions (user_id) ON DELETE CASCADE
  ) ${OPTIONS}`,
  // Keeps the institution's name, so the MSME still sees who looked after that account is deleted.
  // This table must stay last. If it exists, all the others do too.
  `CREATE TABLE IF NOT EXISTS profile_views (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    msme_id CHAR(36) NOT NULL,
    institution_name VARCHAR(120) NOT NULL,
    viewed_at DATETIME NOT NULL,
    INDEX profile_views_msme (msme_id, viewed_at),
    FOREIGN KEY (msme_id) REFERENCES msmes (user_id) ON DELETE CASCADE
  ) ${OPTIONS}`,
];

let ready;

// Registration needs both settings, so nobody can share details without a privacy contact.
export const privacyContact = () => process.env.PRIVACY_CONTACT_EMAIL?.trim() ?? "";
export const hasDatabase = () => Boolean(process.env.DATABASE_URL);
export const registrationIsOpen = () => hasDatabase() && Boolean(privacyContact());

// Connects on first use, so the site can build and show sample pages without a database.
async function connect() {
  if (!hasDatabase()) throw new Error("DATABASE_URL is not set.");
  const address = new URL(process.env.DATABASE_URL);
  address.search = ""; // options in the address can't weaken the security settings below
  const isLocal = ["localhost", "127.0.0.1"].includes(address.hostname);
  const pool = mysql.createPool({
    uri: address.href,
    // Online databases must use encryption and prove they are the right server.
    // MySQL 8 on this computer needs its login key instead.
    ...(isLocal ? { allowPublicKeyRetrieval: true } : { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true, verifyIdentity: true } }),
    connectionLimit: 5,
    maxIdle: 2,
    idleTimeout: 5000,
    connectTimeout: 10000,
    timezone: "Z",
    dateStrings: true,
    charset: "utf8mb4",
  });
  try {
    await pool.query("SELECT 1 FROM profile_views LIMIT 1").catch(async (error) => {
      if (error.code !== "ER_NO_SUCH_TABLE") throw error;
      for (const table of TABLES) await pool.query(table);
    });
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

// Returns rows for SELECT, or a result with affectedRows for changes. Values always go in separately.
export async function query(sql, values = []) {
  const [result] = await (await getPool()).execute(sql, values);
  return result;
}

// Saves every change in the work, or none of them.
export async function transaction(work) {
  const connection = await (await getPool()).getConnection();
  try {
    await connection.beginTransaction();
    await work((sql, values) => connection.execute(sql, values));
    await connection.commit();
  } catch (error) {
    await connection.rollback().catch(() => {}); // keep the original error
    throw error;
  } finally {
    connection.release();
  }
}
