import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { query } from "./db";

const COOKIE = "ph_ucrs_session";
const DAYS = 7;

const hash = (value) => createHash("sha256").update(value).digest("hex");

// The browser keeps the token. The database keeps only its hash, so a leaked database can't be used to log in.
export async function startSession(userId) {
  await endSession();
  const token = randomBytes(32).toString("base64url");
  await query("DELETE FROM ph_ucrs.sessions WHERE expires_at < now()");
  await query(`INSERT INTO ph_ucrs.sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '${DAYS} days')`, [
    hash(token),
    userId,
  ]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DAYS * 24 * 60 * 60,
  });
}

export async function endSession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return;
  await query("DELETE FROM ph_ucrs.sessions WHERE token_hash = $1", [hash(token)]);
  store.delete(COOKIE);
}

// The result is reused while a page loads, so its layout and content share one lookup.
export const requireAccount = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) redirect("/login");
  const [account] = await query(
    `SELECT u.id, u.email, u.role, COALESCE(m.business_name, i.name) AS name,
            m.owner_name AS "ownerName", m.id_type AS "idType", m.id_number AS "idNumber", m.industry, m.size,
            m.years_operating AS "yearsOperating", m.disclosure, i.type AS "institutionType", i.registration_no AS "registrationNo"
     FROM ph_ucrs.sessions s
     JOIN ph_ucrs.users u ON u.id = s.user_id
     LEFT JOIN ph_ucrs.msmes m ON m.user_id = u.id
     LEFT JOIN ph_ucrs.institutions i ON i.user_id = u.id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [hash(token)],
  );
  if (!account) redirect("/login");
  return account;
});

// Every account page and action checks access itself. A layout check alone would not protect them.
export async function requireRole(role) {
  const account = await requireAccount();
  if (account.role !== role) redirect("/account");
  return account;
}

// Saves the attempt before counting, so sending many at once can't get around the limit.
export async function tooManyAttempts(name, value, limit) {
  const key = hash(`${name}:${value}`);
  await query("DELETE FROM ph_ucrs.attempts WHERE created_at < now() - interval '1 day'");
  await query("INSERT INTO ph_ucrs.attempts (attempt_key) VALUES ($1)", [key]);
  const [{ total }] = await query(
    "SELECT count(*)::int AS total FROM ph_ucrs.attempts WHERE attempt_key = $1 AND created_at > now() - interval '15 minutes'",
    [key],
  );
  return total > limit;
}

// Vercel sets this header itself, so visitors can't fake it there.
export async function visitorAddress() {
  return (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}
