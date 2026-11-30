import { randomUUID } from "node:crypto";
import { compareLoans, comparePayment, datesMatch, pairTransactions } from "./matching";
import { formatDate, peso } from "./format";
import { recordTypes } from "./options";
import { changedFields } from "./profile";

// These save matches, disputes and change history. "run" is the open database transaction.
// Lock the business first (see save in record-actions.js), so two matches can't run for it at the same time.

// These names go straight into the SQL, so they must never come from a form.
const TABLES = { transaction: "ph_ucrs.transactions", loan: "ph_ucrs.loans", repayment: "ph_ucrs.repayments" };

export async function openDispute(run, { recordType, record, openedBy, reason }) {
  await run(
    `INSERT INTO ph_ucrs.disputes (id, record_type, record_id, msme_id, institution_id, institution_name, opened_by, reason)
     SELECT $1, $2, $3, $4, i.user_id, i.name, $6, $7 FROM ph_ucrs.institutions i WHERE i.user_id = $5
     ON CONFLICT (record_type, record_id) WHERE status = 'open' DO NOTHING`,
    [randomUUID(), recordType, record.id, record.msmeId, record.institutionId, openedBy, reason],
  );
}

// Returns false if nothing changed. Set institutionId only when the change is to that institution's own record.
export async function logChanges(run, { recordType, recordId, msmeId, institutionId = null, changedBy, disputeId = null }, before, after) {
  const changes = changedFields(before, after);
  for (const change of changes) {
    await run(
      `INSERT INTO ph_ucrs.record_changes
         (msme_id, institution_id, record_type, record_id, field, old_value, new_value, changed_by, dispute_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [msmeId, institutionId, recordType, recordId, change.field, change.before, change.after, changedBy, disputeId],
    );
  }
  return changes.length > 0;
}

export const setVerification = (run, recordType, id, verification) =>
  run(`UPDATE ${TABLES[recordType]} SET verification = $2 WHERE id = $1`, [id, verification]);

// The MSME's matched copy follows the institution's correction.
export async function markCorrected(run, recordType, id) {
  await setVerification(run, recordType, id, "verified");
  if (recordType !== "repayment") await run(`UPDATE ${TABLES[recordType]} SET verification = 'verified' WHERE matched_id = $1`, [id]);
}

// Links the MSME's copy to the institution's record. From then on, only the institution's record counts.
async function linkRecords(run, recordType, { own, theirs, result }, reason) {
  const agrees = result === "match";
  await run(`UPDATE ${TABLES[recordType]} SET matched_id = $2, verification = $3 WHERE id = $1`, [own.id, theirs.id, agrees ? "verified" : "disputed"]);
  // A match doesn't settle a dispute the MSME already opened.
  if (!agrees || theirs.verification !== "disputed") await setVerification(run, recordType, theirs.id, agrees ? "verified" : "disputed");
  if (!agrees) await openDispute(run, { recordType, record: theirs, openedBy: "system", reason });
}

const TRANSACTION = `
  SELECT t.id, t.msme_id AS "msmeId", t.institution_id AS "institutionId", t.source, t.type, t.amount,
         to_char(t.transaction_date, 'YYYY-MM-DD') AS date, t.reference_no AS "referenceNo", t.verification
  FROM ph_ucrs.transactions t
  WHERE t.matched_id IS NULL AND NOT EXISTS (SELECT 1 FROM ph_ucrs.transactions copy WHERE copy.matched_id = t.id)`;

// Looks for the other side's version of this record. Does nothing if it's already linked.
export async function matchTransaction(run, id) {
  const record = (await run(`${TRANSACTION} AND t.id = $1`, [id])).rows[0];
  if (!record?.institutionId) return;

  const isOwn = record.source === "self";
  const others = (
    await run(`${TRANSACTION} AND t.msme_id = $1 AND t.institution_id = $2 AND t.source = $3`, [
      record.msmeId,
      record.institutionId,
      isOwn ? "institution" : "self",
    ])
  ).rows;
  const [pair] = isOwn ? pairTransactions([record], others) : pairTransactions(others, [record]);
  if (!pair) return;
  const { type, amount, date } = pair.own;
  await linkRecords(
    run,
    "transaction",
    pair,
    `These records have the same reference number but different details. The business recorded ${recordTypes[type].label}, ${peso(amount)}, on ${formatDate(date)}.`,
  );
}

const LOAN = `
  SELECT l.id, l.msme_id AS "msmeId", l.institution_id AS "institutionId", l.source, l.principal,
         to_char(l.date_released, 'YYYY-MM-DD') AS "dateReleased", l.reference_no AS "referenceNo", l.verification
  FROM ph_ucrs.loans l`;

// Loans match by institution and reference number.
export async function matchLoan(run, id) {
  const record = (await run(`${LOAN} WHERE l.id = $1`, [id])).rows[0];
  if (!record.institutionId || !record.referenceNo) return;

  const isOwn = record.source === "self";
  const other = (
    await run(`${LOAN} WHERE l.msme_id = $1 AND l.institution_id = $2 AND l.reference_no = $3 AND l.source = $4`, [
      record.msmeId,
      record.institutionId,
      record.referenceNo,
      isOwn ? "institution" : "self",
    ])
  ).rows[0];
  if (!other) return;

  const [own, theirs] = isOwn ? [record, other] : [other, record];
  await linkRecords(
    run,
    "loan",
    { own, theirs, result: compareLoans(own, theirs) },
    `These loans have the same reference number but different details. The business recorded ${peso(own.principal)}, released on ${formatDate(own.dateReleased)}.`,
  );
  await run("UPDATE ph_ucrs.transactions SET loan_id = $2 WHERE loan_id = $1", [own.id, theirs.id]);
  await copyPayments(run, own.id, theirs.id);
}

// Payments the MSME saved on its own copy become claims on the lender's installments.
async function copyPayments(run, ownLoanId, theirLoanId) {
  const payments = (
    await run(
      `SELECT to_char(due_date, 'YYYY-MM-DD') AS "dueDate", to_char(paid_on, 'YYYY-MM-DD') AS "paidOn", amount_paid AS amount
       FROM ph_ucrs.repayments WHERE loan_id = $1 AND paid_on IS NOT NULL ORDER BY due_date`,
      [ownLoanId],
    )
  ).rows;
  if (payments.length === 0) return;
  const installments = (
    await run(`SELECT id, to_char(due_date, 'YYYY-MM-DD') AS "dueDate" FROM ph_ucrs.repayments WHERE loan_id = $1 ORDER BY due_date`, [
      theirLoanId,
    ])
  ).rows;

  for (const payment of payments) {
    // Monthly due dates are at least 28 days apart, so only one can be within 3 days.
    const installment = installments.find((item) => datesMatch(item.dueDate, payment.dueDate));
    if (!installment) continue;
    await run("UPDATE ph_ucrs.repayments SET claimed_paid_on = $2, claimed_amount = $3 WHERE id = $1", [
      installment.id,
      payment.paidOn,
      payment.amount,
    ]);
    await matchPayment(run, installment.id);
  }
}

// Compares the MSME's payment claim with the lender's report, if both exist.
export async function matchPayment(run, id) {
  const record = (
    await run(
      `SELECT r.id, l.msme_id AS "msmeId", l.institution_id AS "institutionId", r.payment_status AS status,
              to_char(r.paid_on, 'YYYY-MM-DD') AS "paidOn", r.amount_paid AS "amountPaid",
              to_char(r.claimed_paid_on, 'YYYY-MM-DD') AS "claimedPaidOn", r.claimed_amount AS "claimedAmount"
       FROM ph_ucrs.repayments r JOIN ph_ucrs.loans l ON l.id = r.loan_id
       WHERE r.id = $1 AND l.source = 'institution'`,
      [id],
    )
  ).rows[0];
  const result = record && comparePayment(record);
  if (!result) return;

  await setVerification(run, "repayment", id, result === "match" ? "verified" : "disputed");
  if (result === "conflict") {
    await openDispute(run, {
      recordType: "repayment",
      record,
      openedBy: "system",
      reason: `The business recorded a payment of ${peso(record.claimedAmount)} on ${formatDate(record.claimedPaidOn)}, which doesn't match the lender's record.`,
    });
  }
}

const REPORTED = {
  transaction: `
    SELECT t.id, t.msme_id AS "msmeId", t.institution_id AS "institutionId", t.verification, t.type, t.amount,
           to_char(t.transaction_date, 'YYYY-MM-DD') AS date
    FROM ph_ucrs.transactions t WHERE t.id = $1 AND t.source = 'institution'`,
  loan: `${LOAN} WHERE l.id = $1 AND l.source = 'institution'`,
  repayment: `
    SELECT r.id, l.msme_id AS "msmeId", l.institution_id AS "institutionId", r.verification, r.payment_status AS status,
           to_char(r.paid_on, 'YYYY-MM-DD') AS "paidOn", r.amount_paid AS "amountPaid", r.amount_due AS "amountDue",
           to_char(r.due_date, 'YYYY-MM-DD') AS "dueDate", to_char(l.date_released, 'YYYY-MM-DD') AS "dateReleased"
    FROM ph_ucrs.repayments r JOIN ph_ucrs.loans l ON l.id = r.loan_id
    WHERE r.id = $1 AND l.source = 'institution'`,
};

// Finds a record reported by an institution. The type may come from a form, so it must be one listed above.
export async function findReported(run, recordType, id) {
  if (!Object.hasOwn(REPORTED, recordType)) return undefined;
  return (await run(REPORTED[recordType], [id])).rows[0];
}
