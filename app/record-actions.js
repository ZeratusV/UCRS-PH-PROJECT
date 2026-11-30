"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { ACTIVE, todayInManila } from "@/lib/account-data";
import { readRecord, text, typed } from "@/lib/account-rules";
import { transaction } from "@/lib/db";
import { buildSchedule, cleanId, paymentStatus, readCorrection, readInstallment, readLinks, readLoan, readPayment } from "@/lib/loan-rules";
import { findReported, logChanges, markCorrected, matchLoan, matchPayment, matchTransaction, openDispute, setVerification } from "@/lib/reconcile";
import { requireRole } from "@/lib/session";

// Anyone can call these directly, so each one checks its own input, login, role and consent.

const MAX_RECORDS = 1000; // for each source, so one institution can't use up another's limit
const MAX_LOANS = 50;
const GONE = "That record can't be changed. Reload the page to see its latest details.";

// Throwing this undoes every change and shows the message on the form.
class Refused extends Error {}
const refuse = (message) => {
  throw new Refused(message);
};

function checked({ values, error }) {
  if (error) refuse(error);
  return values;
}

// Runs one change at a time for each business, so matching never works from old records.
async function save(form, findBusiness, work) {
  try {
    await transaction(async (run) => {
      const msmeId = typeof findBusiness === "string" ? findBusiness : await findBusiness(run);
      const { rows } = await run("SELECT user_id FROM ph_ucrs.msmes WHERE user_id = $1 FOR NO KEY UPDATE", [msmeId]);
      if (rows.length === 0) refuse(GONE);
      await work(run, msmeId);
    });
  } catch (failure) {
    const fail = (error) => ({ error, fields: typed(form) });
    if (failure instanceof Refused) return fail(failure.message);
    if (failure.code === "23505") return fail("That reference number is already saved. Use a different one."); // already used
    if (failure.code === "23503") return fail(GONE); // the institution or loan was just deleted
    throw failure;
  }
  revalidatePath("/account", "layout");
  return { saved: randomUUID() };
}

// Consent can't be cancelled until this change is saved. Returns the institution's name.
async function requireConsent(run, institutionId, msmeId, message) {
  const { rows } = await run(
    `SELECT i.name FROM ph_ucrs.consents c JOIN ph_ucrs.institutions i ON i.user_id = c.institution_id
     WHERE c.msme_id = $1 AND c.institution_id = $2 AND ${ACTIVE} FOR SHARE OF c`,
    [msmeId, institutionId],
  );
  if (rows.length === 0) refuse(message);
  return rows[0].name;
}
const NO_CONSENT = "You don't have active consent from this business.";
const NOT_CONNECTED = "Choose an institution that currently has access to your records.";

async function checkLimit(run, table, limit, msmeId, institutionId) {
  const { rows } = await run(
    `SELECT count(*)::int AS total FROM ${table}
     WHERE msme_id = $1 AND source = $2 AND ($2 = 'self' OR institution_id = $3)`,
    [msmeId, institutionId ? "institution" : "self", institutionId],
  );
  if (rows[0].total >= limit) refuse(`You've reached the limit of ${limit}.`);
}

// "reporter" is the institution adding the record. It's null when the MSME adds its own.
async function insertTransaction(run, form, msmeId, reporter) {
  const values = checked(readRecord(form, todayInManila()));
  const links = checked(readLinks(form));
  const institutionId = reporter ?? (links.institutionId || null);
  const name = institutionId ? await requireConsent(run, institutionId, msmeId, reporter ? NO_CONSENT : NOT_CONNECTED) : "";
  await checkLimit(run, "ph_ucrs.transactions", MAX_RECORDS, msmeId, reporter);

  if (links.loanId) {
    // Institutions can link only their own loans. MSMEs can link any loan that isn't a hidden copy.
    const { rows } = await run(
      `SELECT id FROM ph_ucrs.loans WHERE id = $1 AND msme_id = $2 AND matched_id IS NULL
         AND ($3::text IS NULL OR (source = 'institution' AND institution_id = $3))`,
      [links.loanId, msmeId, reporter],
    );
    if (rows.length === 0) refuse("Choose a loan from the list.");
  }

  const id = randomUUID();
  await run(
    `INSERT INTO ph_ucrs.transactions
       (id, msme_id, institution_id, institution_name, source, transaction_date, type, amount, note, reference_no, loan_id, verification)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [
      id,
      msmeId,
      institutionId,
      name,
      reporter ? "institution" : "self",
      values.date,
      values.type,
      values.amount,
      values.note,
      links.referenceNo,
      links.loanId || null,
      reporter ? "institution_reported" : "self_reported",
    ],
  );
  await matchTransaction(run, id);
}

async function insertLoan(run, form, msmeId, reporter) {
  const values = checked(readLoan(form, todayInManila()));
  const institutionId = reporter ?? (cleanId(text(form, "institutionId")) || null);
  // Without a reference number, the same loan could be counted twice.
  if (institutionId && !values.referenceNo) refuse("Enter the loan's reference number, so both sides' records can be matched.");
  const lender = institutionId
    ? await requireConsent(run, institutionId, msmeId, reporter ? NO_CONSENT : NOT_CONNECTED)
    : text(form, "lenderName");
  if (!lender || lender.length > 120) refuse("Choose a lender, or enter a lender name of up to 120 characters.");
  await checkLimit(run, "ph_ucrs.loans", MAX_LOANS, msmeId, reporter);

  const id = randomUUID();
  const verification = reporter ? "institution_reported" : "self_reported";
  await run(
    `INSERT INTO ph_ucrs.loans
       (id, msme_id, institution_id, lender_name, source, reference_no, principal, purpose, date_released, verification)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [id, msmeId, institutionId, lender, reporter ? "institution" : "self", values.referenceNo, values.principal, values.purpose, values.dateReleased, verification],
  );
  for (const { dueDate, amountDue } of buildSchedule(values.firstDue, values.installments, values.installmentAmount)) {
    await run("INSERT INTO ph_ucrs.repayments (id, loan_id, due_date, amount_due, verification) VALUES ($1, $2, $3, $4, $5)", [
      randomUUID(),
      id,
      dueDate,
      amountDue,
      verification,
    ]);
  }
  await matchLoan(run, id);
}

export async function addRecord(_previous, form) {
  const account = await requireRole("msme");
  return save(form, account.id, (run) => insertTransaction(run, form, account.id, null));
}

export async function addLoan(_previous, form) {
  const account = await requireRole("msme");
  return save(form, account.id, (run) => insertLoan(run, form, account.id, null));
}

export async function submitRecord(_previous, form) {
  const account = await requireRole("institution");
  const msmeId = cleanId(form.get("businessId"));
  return save(form, msmeId, (run) => insertTransaction(run, form, msmeId, account.id));
}

export async function submitLoan(_previous, form) {
  const account = await requireRole("institution");
  const msmeId = cleanId(form.get("businessId"));
  return save(form, msmeId, (run) => insertLoan(run, form, msmeId, account.id));
}

// Only the MSME's own records can be deleted, and only before they're matched. The history keeps a note of what was deleted.
export async function deleteRecord(_previous, form) {
  const account = await requireRole("msme");
  return save(form, account.id, async (run) => {
    const { rows } = await run(
      `DELETE FROM ph_ucrs.transactions WHERE id = $1 AND msme_id = $2 AND source = 'self' AND matched_id IS NULL
       RETURNING id, type, amount, to_char(transaction_date, 'YYYY-MM-DD') AS date`,
      [cleanId(form.get("id")), account.id],
    );
    if (rows.length === 0) refuse(GONE);
    const { id, type, amount, date } = rows[0];
    const about = { recordType: "transaction", recordId: id, msmeId: account.id, changedBy: account.name };
    await logChanges(run, about, { record: "Saved", type, amount, date }, { record: "Deleted", type: null, amount: null, date: null });
  });
}

export async function deleteLoan(_previous, form) {
  const account = await requireRole("msme");
  return save(form, account.id, async (run) => {
    const { rows } = await run(
      `DELETE FROM ph_ucrs.loans WHERE id = $1 AND msme_id = $2 AND source = 'self' AND matched_id IS NULL
       RETURNING id, lender_name AS lender, principal, to_char(date_released, 'YYYY-MM-DD') AS "dateReleased"`,
      [cleanId(form.get("id")), account.id],
    );
    if (rows.length === 0) refuse(GONE);
    const { id, ...before } = rows[0];
    const about = { recordType: "loan", recordId: id, msmeId: account.id, changedBy: account.name };
    await logChanges(run, about, { record: "Saved", ...before }, { record: "Deleted", lender: null, principal: null, dateReleased: null });
  });
}

// On the MSME's own loan, this updates the payment. On an institution's loan, it's a claim compared with the lender's record.
export async function recordPayment(_previous, form) {
  const account = await requireRole("msme");
  return save(form, account.id, async (run) => {
    const { rows } = await run(
      `SELECT r.id, l.source, r.verification, r.amount_due AS "amountDue", r.payment_status AS status,
              to_char(r.due_date, 'YYYY-MM-DD') AS "dueDate", to_char(l.date_released, 'YYYY-MM-DD') AS "dateReleased",
              to_char(r.paid_on, 'YYYY-MM-DD') AS "paidOn", r.amount_paid AS "amountPaid",
              to_char(r.claimed_paid_on, 'YYYY-MM-DD') AS "claimedPaidOn", r.claimed_amount AS "claimedAmount"
       FROM ph_ucrs.repayments r JOIN ph_ucrs.loans l ON l.id = r.loan_id
       WHERE r.id = $1 AND l.msme_id = $2 AND l.matched_id IS NULL`,
      [cleanId(form.get("id")), account.id],
    );
    const item = rows[0];
    if (!item) refuse(GONE);
    const { paidOn, amount } = checked(readPayment(form, todayInManila(), item));
    const about = { recordType: "repayment", recordId: item.id, msmeId: account.id, changedBy: account.name };

    if (item.source === "self") {
      const after = { status: paymentStatus(item.dueDate, paidOn), paidOn, amountPaid: amount };
      if (!(await logChanges(run, about, item, after))) refuse("This payment is already saved.");
      await run("UPDATE ph_ucrs.repayments SET payment_status = $2, paid_on = $3, amount_paid = $4 WHERE id = $1", [
        item.id,
        after.status,
        paidOn,
        amount,
      ]);
      return;
    }
    // Once the record is confirmed or disputed, changes go through a dispute.
    if (item.verification !== "institution_reported") refuse("This payment has already been confirmed or disputed.");
    if (!(await logChanges(run, about, item, { claimedPaidOn: paidOn, claimedAmount: amount }))) refuse("This payment is already saved.");
    await run("UPDATE ph_ucrs.repayments SET claimed_paid_on = $2, claimed_amount = $3 WHERE id = $1", [item.id, paidOn, amount]);
    await matchPayment(run, item.id);
  });
}

// Finds which business a record belongs to, but only if this institution reported it.
const businessOf = (recordType, id, institutionId) => async (run) => {
  const record = await findReported(run, recordType, id);
  return record?.institutionId === institutionId ? record.msmeId : refuse(GONE);
};

const saveInstallment = (run, id, { status, paidOn, amountPaid }) =>
  run("UPDATE ph_ucrs.repayments SET payment_status = $2, paid_on = $3, amount_paid = $4 WHERE id = $1", [id, status, paidOn, amountPaid]);

function installmentValues(form, item) {
  const { status, paidOn, amount } = checked(readInstallment(form, todayInManila(), item));
  return { status, paidOn, amountPaid: amount };
}

export async function updateInstallment(_previous, form) {
  const account = await requireRole("institution");
  const id = cleanId(form.get("id"));
  return save(form, businessOf("repayment", id, account.id), async (run, msmeId) => {
    await requireConsent(run, account.id, msmeId, NO_CONSENT);
    const item = await findReported(run, "repayment", id);
    if (item?.institutionId !== account.id) refuse(GONE);
    if (item.verification === "disputed") refuse("This installment is disputed. Use the Disputes page to correct it.");

    const after = installmentValues(form, item);
    const about = { recordType: "repayment", recordId: id, msmeId, institutionId: account.id, changedBy: account.name };
    if (!(await logChanges(run, about, item, after))) refuse("This installment already has these details.");
    await saveInstallment(run, id, after);
    // The MSME confirmed the old details, not these ones.
    await setVerification(run, "repayment", id, "institution_reported");
    await matchPayment(run, id);
  });
}

// Confirming or disputing is only for records an institution has reported. Future installments don't count yet.
async function findForReview(run, recordType, form, msmeId) {
  const record = await findReported(run, recordType, cleanId(form.get("id")));
  if (record?.msmeId !== msmeId || record.status === "pending") refuse(GONE);
  return record;
}

export async function confirmRecord(_previous, form) {
  const account = await requireRole("msme");
  return save(form, account.id, async (run) => {
    const recordType = text(form, "recordType");
    const record = await findForReview(run, recordType, form, account.id);
    if (record.verification !== "institution_reported") refuse(GONE);
    await setVerification(run, recordType, record.id, "verified");
  });
}

export async function disputeRecord(_previous, form) {
  const account = await requireRole("msme");
  return save(form, account.id, async (run) => {
    const recordType = text(form, "recordType");
    const reason = text(form, "reason");
    if (!reason || reason.length > 500) refuse("Explain what's wrong in up to 500 characters.");
    const record = await findForReview(run, recordType, form, account.id);
    if (record.verification === "disputed") refuse(GONE);
    if (!record.institutionId) refuse("This institution deleted its account, so it can't review the record.");
    await setVerification(run, recordType, record.id, "disputed");
    await openDispute(run, { recordType, record, openedBy: "msme", reason });
  });
}

async function correctRecord(run, recordType, record, form, about) {
  if (recordType === "repayment") {
    const after = installmentValues(form, record);
    const changed = await logChanges(run, about, record, after);
    await saveInstallment(run, record.id, after);
    return changed;
  }

  const after = checked(readCorrection(recordType, form, todayInManila()));
  const changed = await logChanges(run, about, record, after);
  if (recordType === "transaction") {
    await run("UPDATE ph_ucrs.transactions SET type = $2, amount = $3, transaction_date = $4 WHERE id = $1", [
      record.id,
      after.type,
      after.amount,
      after.date,
    ]);
    return changed;
  }

  // shortcut: a correction can't change a loan's payment schedule, add this if lenders need to fix due dates or amounts
  const { rows } = await run(
    `SELECT sum(amount_due) + 1 >= $2::numeric AS "coversLoan",
            $3::date <= least(min(due_date), min(paid_on), min(claimed_paid_on)) AS "dateFits"
     FROM ph_ucrs.repayments WHERE loan_id = $1`,
    [record.id, after.principal, after.dateReleased],
  );
  if (!rows[0].coversLoan) refuse("The amount borrowed can't be more than the total of its installments.");
  if (!rows[0].dateFits) refuse("The release date can't be after the first due date or a recorded payment.");
  await run("UPDATE ph_ucrs.loans SET principal = $2, date_released = $3 WHERE id = $1", [record.id, after.principal, after.dateReleased]);
  return changed;
}

// Only the institution that holds the record can do this. It still works after consent ends, so MSMEs can get errors fixed.
export async function resolveDispute(_previous, form) {
  const account = await requireRole("institution");
  const id = cleanId(form.get("id"));
  const findDispute = async (run) =>
    (
      await run(
        `SELECT msme_id AS "msmeId", record_type AS "recordType", record_id AS "recordId" FROM ph_ucrs.disputes
         WHERE id = $1 AND institution_id = $2 AND status = 'open'`,
        [id, account.id],
      )
    ).rows[0] ?? refuse("This dispute has already been resolved. Reload the page to see the decision.");

  return save(
    form,
    async (run) => (await findDispute(run)).msmeId,
    async (run, msmeId) => {
      const { recordType, recordId } = await findDispute(run);
      const decision = text(form, "decision");
      const note = text(form, "note");
      if (decision !== "corrected" && decision !== "kept") refuse("Choose to correct or keep the record.");
      if (note.length > 500) refuse("Use up to 500 characters for the note.");
      if (decision === "kept" && !note) refuse("Add a note explaining why the record is correct.");

      if (decision === "corrected") {
        const record = await findReported(run, recordType, recordId);
        if (record?.institutionId !== account.id) refuse(GONE);
        const about = { recordType, recordId, msmeId, institutionId: account.id, changedBy: account.name, disputeId: id };
        if (!(await correctRecord(run, recordType, record, form, about))) {
          refuse("Change at least one detail. If the record is already right, keep it and add a note.");
        }
        await markCorrected(run, recordType, recordId);
        // The corrected details may now match one of the MSME's records.
        if (recordType === "transaction") await matchTransaction(run, recordId);
      }
      await run("UPDATE ph_ucrs.disputes SET status = $2, resolution_note = $3, resolved_at = now() WHERE id = $1", [id, decision, note]);
    },
  );
}
