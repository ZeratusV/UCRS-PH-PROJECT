"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { todayInManila } from "@/lib/account-data";
import { cleanIdNumber, hashPassword, readLogin, readRecord, readRegistration, verifyPassword } from "@/lib/account-rules";
import { hasDatabase, query, registrationIsOpen, transaction } from "@/lib/db";
import { endSession, requireAccount, requireRole, startSession, tooManyAttempts, visitorAddress } from "@/lib/session";

// Anyone can call these directly, so each one checks its own input, login and role.

const NOT_READY = "Accounts aren't available yet. You can still explore the sample accounts.";
const TOO_MANY = "Too many attempts. Wait 15 minutes, then try again.";
const MAX_RECORDS = 1000;

// Sends back what people typed, except the password, so they don't have to start over.
function typed(form) {
  const entries = [...form].filter(([name, value]) => name !== "password" && !name.startsWith("$") && typeof value === "string");
  return Object.fromEntries(entries.slice(0, 20).map(([name, value]) => [name, value.slice(0, 300)]));
}

const formId = (form) => String(form.get("id") ?? "").slice(0, 36);

export async function register(_previous, form) {
  const fail = (error) => ({ error, fields: typed(form) });
  const { values, error } = readRegistration(form);
  if (error) return fail(error);
  if (!registrationIsOpen()) return fail(NOT_READY);
  // High enough for a class that shares one internet connection.
  if (await tooManyAttempts("register", await visitorAddress(), 30)) return fail(TOO_MANY);

  const id = randomUUID();
  const passwordHash = await hashPassword(values.password);
  let duplicate;
  try {
    await transaction(async (run) => {
      duplicate = "That email already has an account. Log in or use another email.";
      await run(
        `INSERT INTO users (id, email, password_hash, role, privacy_accepted_at, created_at)
         VALUES (?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())`,
        [id, values.email, passwordHash, values.role],
      );
      if (values.role === "msme") {
        duplicate = "That registration or permit number already has an account.";
        await run(
          `INSERT INTO msmes (user_id, business_name, owner_name, industry, id_type, id_number, size, years_operating)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [id, values.businessName, values.ownerName, values.industry, values.idType, values.idNumber, values.size, values.yearsOperating],
        );
      } else {
        await run("INSERT INTO institutions (user_id, name, type, registration_no) VALUES (?, ?, ?, ?)", [
          id,
          values.institutionName,
          values.institutionType,
          values.registrationNo,
        ]);
      }
    });
  } catch (failure) {
    if (failure.code === "ER_DUP_ENTRY") return fail(duplicate);
    throw failure;
  }

  await startSession(id);
  redirect("/account");
}

export async function logIn(_previous, form) {
  const fail = (error) => ({ error, fields: typed(form) });
  const { email, password } = readLogin(form);
  if (!email || email.length > 254 || !password || password.length > 128) return fail("Enter your email and password.");
  if (!hasDatabase()) return fail(NOT_READY);
  if (await tooManyAttempts("login-address", await visitorAddress(), 60)) return fail(TOO_MANY);
  if (await tooManyAttempts("login-email", email, 10)) return fail(TOO_MANY);

  const [user] = await query("SELECT id, password_hash AS passwordHash FROM users WHERE email = ?", [email]);
  if (!(await verifyPassword(password, user?.passwordHash))) return fail("That email or password is incorrect.");

  await startSession(user.id);
  redirect("/account");
}

export async function logOut() {
  await endSession();
  redirect("/login");
}

export async function addRecord(_previous, form) {
  const account = await requireRole("msme");
  const { values, error } = readRecord(form, todayInManila());
  if (error) return { error, fields: typed(form) };

  // shortcut: simultaneous requests can go slightly over the limit, lock the account if the limit must be exact
  const [{ total }] = await query("SELECT COUNT(*) AS total FROM transactions WHERE msme_id = ?", [account.id]);
  if (total >= MAX_RECORDS) return { error: `You've reached the limit of ${MAX_RECORDS} records. Delete one to add another.`, fields: typed(form) };

  const id = randomUUID();
  await query(
    `INSERT INTO transactions (id, msme_id, transaction_date, type, amount, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())`,
    [id, account.id, values.date, values.type, values.amount, values.note],
  );
  revalidatePath("/account", "layout");
  return { saved: id };
}

export async function deleteRecord(form) {
  const account = await requireRole("msme");
  await query("DELETE FROM transactions WHERE id = ? AND msme_id = ?", [formId(form), account.id]);
  revalidatePath("/account", "layout");
}

export async function requestAccess(_previous, form) {
  const account = await requireRole("institution");
  const idNumber = cleanIdNumber(form.get("idNumber")).slice(0, 40);
  const fail = (error) => ({ error, fields: typed(form) });
  if (!idNumber) return fail("Enter the business's DTI registration or permit number.");
  if (await tooManyAttempts("request", account.id, 20)) return fail(TOO_MANY);

  const [business] = await query("SELECT user_id AS id FROM msmes WHERE id_number = ?", [idNumber]);
  if (!business) return fail("No business is registered with that number.");

  const pair = [business.id, account.id];
  const added = await query(
    "INSERT IGNORE INTO consents (msme_id, institution_id, status, requested_at) VALUES (?, ?, 'requested', UTC_TIMESTAMP())",
    pair,
  );
  if (added.affectedRows === 0) {
    // Ask again only if the earlier request was declined, cancelled or has expired.
    const renewed = await query(
      `UPDATE consents
       SET status = 'requested', requested_at = UTC_TIMESTAMP(), granted_at = NULL, expires_at = NULL, revoked_at = NULL
       WHERE msme_id = ? AND institution_id = ?
         AND (status IN ('declined', 'revoked') OR (status = 'granted' AND expires_at <= UTC_TIMESTAMP()))`,
      pair,
    );
    if (renewed.affectedRows === 0) return fail("You already have access or a pending request for this business.");
  }
  revalidatePath("/account", "layout");
  return { saved: randomUUID() };
}

export async function approveAccess(form) {
  const account = await requireRole("msme");
  await query(
    `UPDATE consents
     SET status = 'granted', granted_at = UTC_TIMESTAMP(), expires_at = UTC_TIMESTAMP() + INTERVAL 2 YEAR
     WHERE msme_id = ? AND institution_id = ? AND status = 'requested'`,
    [account.id, formId(form)],
  );
  revalidatePath("/account", "layout");
}

export async function declineAccess(form) {
  const account = await requireRole("msme");
  await query("UPDATE consents SET status = 'declined' WHERE msme_id = ? AND institution_id = ? AND status = 'requested'", [
    account.id,
    formId(form),
  ]);
  revalidatePath("/account", "layout");
}

export async function cancelAccess(form) {
  const account = await requireRole("msme");
  await query(
    "UPDATE consents SET status = 'revoked', revoked_at = UTC_TIMESTAMP() WHERE msme_id = ? AND institution_id = ? AND status = 'granted'",
    [account.id, formId(form)],
  );
  revalidatePath("/account", "layout");
}

export async function deleteAccount(_previous, form) {
  const account = await requireAccount();
  if (await tooManyAttempts("delete", account.id, 10)) return { error: TOO_MANY };
  const { password } = readLogin(form);
  const [user] = await query("SELECT password_hash AS passwordHash FROM users WHERE id = ?", [account.id]);
  if (password.length > 128 || !(await verifyPassword(password, user?.passwordHash))) return { error: "That password is incorrect." };

  // Deletes each kind of data directly, in case the database host doesn't delete linked rows.
  await transaction(async (run) => {
    await run("DELETE FROM transactions WHERE msme_id = ?", [account.id]);
    await run("DELETE FROM profile_views WHERE msme_id = ?", [account.id]);
    await run("DELETE FROM consents WHERE msme_id = ? OR institution_id = ?", [account.id, account.id]);
    await run("DELETE FROM sessions WHERE user_id = ?", [account.id]);
    await run("DELETE FROM msmes WHERE user_id = ?", [account.id]);
    await run("DELETE FROM institutions WHERE user_id = ?", [account.id]);
    await run("DELETE FROM users WHERE id = ?", [account.id]);
  });
  await endSession();
  redirect("/");
}
