"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cleanIdNumber, hashPassword, isIdNumber, readLogin, readRegistration, typed, verifyPassword } from "@/lib/account-rules";
import { readDisclosure } from "@/lib/disclosure";
import { cleanId } from "@/lib/loan-rules";
import { hasDatabase, query, registrationIsOpen, transaction } from "@/lib/db";
import { endSession, requireAccount, requireRole, startSession, tooManyAttempts, visitorAddress } from "@/lib/session";

// Anyone can call these directly, so each one checks its own input, login and role.

const NOT_READY = "Accounts are unavailable right now. You can still explore the sample accounts.";
const TOO_MANY = "Too many attempts. Wait 15 minutes, then try again.";

const formId = (form) => cleanId(form.get("id"));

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
        `INSERT INTO ph_ucrs.users (id, email, password_hash, role) VALUES ($1, $2, $3, $4)`,
        [id, values.email, passwordHash, values.role],
      );
      if (values.role === "msme") {
        duplicate = "That registration or permit number already has an account.";
        await run(
          `INSERT INTO ph_ucrs.msmes (user_id, business_name, owner_name, industry, id_type, id_number, size, years_operating, disclosure)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [id, values.businessName, values.ownerName, values.industry, values.idType, values.idNumber, values.size, values.yearsOperating, values.disclosure],
        );
      } else {
        await run("INSERT INTO ph_ucrs.institutions (user_id, name, type, registration_no) VALUES ($1, $2, $3, $4)", [
          id,
          values.institutionName,
          values.institutionType,
          values.registrationNo,
        ]);
      }
    });
  } catch (failure) {
    if (failure.code === "23505") return fail(duplicate); // Postgres: this value is already used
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

  const [user] = await query('SELECT id, password_hash AS "passwordHash" FROM ph_ucrs.users WHERE email = $1', [email]);
  if (!(await verifyPassword(password, user?.passwordHash))) return fail("That email or password is incorrect.");

  await startSession(user.id);
  redirect("/account");
}

export async function logOut() {
  await endSession();
  redirect("/login");
}

export async function requestAccess(_previous, form) {
  const account = await requireRole("institution");
  const idNumber = cleanIdNumber(form.get("idNumber")).slice(0, 40);
  const fail = (error) => ({ error, fields: typed(form) });
  if (!isIdNumber(idNumber)) return fail("Enter the business's DTI registration or permit number.");
  if (await tooManyAttempts("request", account.id, 20)) return fail(TOO_MANY);

  const [business] = await query("SELECT user_id AS id FROM ph_ucrs.msmes WHERE id_number = $1", [idNumber]);
  if (!business) return fail("No business is registered with that number.");

  const pair = [business.id, account.id];
  const added = await query(
    `INSERT INTO ph_ucrs.consents (msme_id, institution_id, status) VALUES ($1, $2, 'requested')
     ON CONFLICT (msme_id, institution_id) DO NOTHING RETURNING msme_id`,
    pair,
  );
  if (added.length === 0) {
    // Ask again only if the earlier request was declined, cancelled or has expired.
    const renewed = await query(
      `UPDATE ph_ucrs.consents
       SET status = 'requested', requested_at = now(), granted_at = NULL, expires_at = NULL, revoked_at = NULL
       WHERE msme_id = $1 AND institution_id = $2
         AND (status IN ('declined', 'revoked') OR (status = 'granted' AND expires_at <= now()))
       RETURNING msme_id`,
      pair,
    );
    if (renewed.length === 0) return fail("You already have access or a pending request for this business.");
  }
  revalidatePath("/account", "layout");
  return { saved: randomUUID() };
}

export async function approveAccess(form) {
  const account = await requireRole("msme");
  await query(
    `UPDATE ph_ucrs.consents
     SET status = 'granted', granted_at = now(), expires_at = now() + interval '18 months',
         shared = (SELECT disclosure FROM ph_ucrs.msmes WHERE user_id = $1)
     WHERE msme_id = $1 AND institution_id = $2 AND status = 'requested'`,
    [account.id, formId(form)],
  );
  revalidatePath("/account", "layout");
}

export async function declineAccess(form) {
  const account = await requireRole("msme");
  await query("UPDATE ph_ucrs.consents SET status = 'declined' WHERE msme_id = $1 AND institution_id = $2 AND status = 'requested'", [
    account.id,
    formId(form),
  ]);
  revalidatePath("/account", "layout");
}

export async function cancelAccess(form) {
  const account = await requireRole("msme");
  await query(
    "UPDATE ph_ucrs.consents SET status = 'revoked', revoked_at = now() WHERE msme_id = $1 AND institution_id = $2 AND status = 'granted'",
    [account.id, formId(form)],
  );
  revalidatePath("/account", "layout");
}

// Choosing less takes effect at once, even for institutions already approved. Choosing more applies to approvals from now on.
export async function saveDisclosure(_previous, form) {
  const account = await requireRole("msme");
  const shared = readDisclosure(form);
  await transaction(async (run) => {
    await run("UPDATE ph_ucrs.msmes SET disclosure = $2 WHERE user_id = $1", [account.id, shared]);
    await run(
      "UPDATE ph_ucrs.consents SET shared = ARRAY(SELECT kind FROM unnest(shared) AS kind WHERE kind = ANY($2)) WHERE msme_id = $1",
      [account.id, shared],
    );
  });
  revalidatePath("/account", "layout");
  return { saved: randomUUID() };
}

export async function deleteAccount(_previous, form) {
  const account = await requireAccount();
  if (await tooManyAttempts("delete", account.id, 10)) return { error: TOO_MANY };
  const { password } = readLogin(form);
  const [user] = await query('SELECT password_hash AS "passwordHash" FROM ph_ucrs.users WHERE id = $1', [account.id]);
  if (password.length > 128 || !(await verifyPassword(password, user?.passwordHash))) return { error: "That password is incorrect." };

  // Deletes each kind of data directly, so none is left if a table link is ever changed.
  // Records an institution reported stay with the business, under the institution's saved name.
  await transaction(async (run) => {
    // Locks the account first, so nothing new can be added to it while it's being deleted.
    await run("SELECT 1 FROM ph_ucrs.msmes WHERE user_id = $1 FOR UPDATE", [account.id]);
    await run("SELECT 1 FROM ph_ucrs.institutions WHERE user_id = $1 FOR UPDATE", [account.id]);
    await run(
      `UPDATE ph_ucrs.disputes SET status = 'closed', resolved_at = now(),
         resolution_note = 'This institution deleted its account, so the record was not changed.'
       WHERE institution_id = $1 AND status = 'open'`,
      [account.id],
    );
    await run("DELETE FROM ph_ucrs.record_changes WHERE msme_id = $1", [account.id]);
    await run("DELETE FROM ph_ucrs.disputes WHERE msme_id = $1", [account.id]);
    await run("DELETE FROM ph_ucrs.transactions WHERE msme_id = $1", [account.id]);
    await run("DELETE FROM ph_ucrs.repayments WHERE loan_id IN (SELECT id FROM ph_ucrs.loans WHERE msme_id = $1)", [account.id]);
    await run("DELETE FROM ph_ucrs.loans WHERE msme_id = $1", [account.id]);
    await run("DELETE FROM ph_ucrs.profile_views WHERE msme_id = $1", [account.id]);
    await run("DELETE FROM ph_ucrs.consents WHERE msme_id = $1 OR institution_id = $1", [account.id]);
    await run("DELETE FROM ph_ucrs.sessions WHERE user_id = $1", [account.id]);
    await run("DELETE FROM ph_ucrs.msmes WHERE user_id = $1", [account.id]);
    await run("DELETE FROM ph_ucrs.institutions WHERE user_id = $1", [account.id]);
    await run("DELETE FROM ph_ucrs.users WHERE id = $1", [account.id]);
  });
  await endSession();
  redirect("/");
}
