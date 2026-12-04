import { query } from "./db";
import { limitToShared, typesFor } from "./disclosure";
import { recordTypes, verificationLabels } from "./options";
import { buildProfile } from "./profile";

// "Today" in the Philippines. The server's own clock uses UTC.
export const todayInManila = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());

// Consent counts only if it was approved and hasn't ended. Every access check uses this.
export const ACTIVE = "c.status = 'granted' AND c.expires_at > now()";
// An approved consent shows as expired once its end date passes.
const STATUS = "CASE WHEN c.status = 'granted' AND c.expires_at <= now() THEN 'expired' ELSE c.status END";

// The MSME's matched copies are left out, because the institution's version counts instead.
// With an institution ID, returns only the records that institution reported.
const REPORTED_BY = "($2::text IS NULL OR (source = 'institution' AND institution_id = $2))";

export async function getRecords(msmeId, institutionId = null) {
  const rows = await query(
    `SELECT id, to_char(transaction_date, 'YYYY-MM-DD') AS date, type, amount, note, source, verification,
            institution_id AS "institutionId", institution_name AS "institutionName", reference_no AS "referenceNo",
            (SELECT l.lender_name FROM ph_ucrs.loans l WHERE l.id = loan_id) AS "loanLender"
     FROM ph_ucrs.transactions
     WHERE msme_id = $1 AND matched_id IS NULL AND ${REPORTED_BY}
     ORDER BY transaction_date DESC, created_at DESC, id`,
    [msmeId, institutionId],
  );
  return rows.map(({ institutionName, ...row }) => ({
    ...row,
    kind: recordTypes[row.type].kind,
    category: recordTypes[row.type].label,
    description: row.note || recordTypes[row.type].label,
    amount: Number(row.amount),
    sourceName: row.source === "institution" ? institutionName : institutionName && `Own record through ${institutionName}`,
    verification: verificationLabels[row.verification],
  }));
}

export async function getLoans(msmeId, institutionId = null) {
  const rows = await query(
    `SELECT id, source, institution_id AS "institutionId", lender_name AS lender, reference_no AS "referenceNo",
            principal::float8 AS principal, purpose,
            (SELECT i.type FROM ph_ucrs.institutions i WHERE i.user_id = ph_ucrs.loans.institution_id) AS "lenderType", to_char(date_released, 'YYYY-MM-DD') AS "dateReleased", verification,
            (SELECT json_agg(json_build_object(
               'id', r.id, 'dueDate', r.due_date, 'amountDue', r.amount_due, 'status', r.payment_status,
               'paidOn', r.paid_on, 'amountPaid', r.amount_paid, 'claimedPaidOn', r.claimed_paid_on,
               'claimedAmount', r.claimed_amount, 'verification', r.verification) ORDER BY r.due_date)
             FROM ph_ucrs.repayments r WHERE r.loan_id = ph_ucrs.loans.id) AS installments
     FROM ph_ucrs.loans
     WHERE msme_id = $1 AND matched_id IS NULL AND ${REPORTED_BY}
     ORDER BY date_released DESC, created_at DESC, id`,
    [msmeId, institutionId],
  );
  const label = (row) => ({ ...row, verification: verificationLabels[row.verification] });
  return rows.map((loan) => ({ ...label(loan), installments: loan.installments.map(label) }));
}

// Check that the viewer may see this business before calling this.
// "shared" is what the business agreed to share with an institution. Without it, this is the business's own full view.
export async function getProfile(msmeId, shared = null) {
  const [all, loans, pairs] = await Promise.all([
    getRecords(msmeId),
    getLoans(msmeId),
    query(
      `SELECT verification FROM ph_ucrs.transactions WHERE msme_id = $1 AND matched_id IS NOT NULL AND type = ANY($2)
       UNION ALL SELECT verification FROM ph_ucrs.loans WHERE msme_id = $1 AND matched_id IS NOT NULL`,
      [msmeId, shared ? typesFor(shared) : Object.keys(recordTypes)],
    ),
  ]);
  const seen = shared ? limitToShared({ records: all, loans }, shared) : { records: all, loans };
  const hidden = shared ? { income: !shared.includes("income"), expenses: !shared.includes("expenses") } : {};
  return buildProfile({ today: todayInManila(), ...seen, pairs: pairs.map((pair) => pair.verification), hidden });
}

// After consent ends, an institution sees only the ID number, not the business name.
const DISPUTES = `
  SELECT d.id, d.record_type AS "recordType", d.record_id AS "recordId", d.institution_name AS "institutionName",
         d.opened_by AS "openedBy", d.reason, d.status, d.resolution_note AS note,
         d.created_at AS "createdAt", d.resolved_at AS "resolvedAt",
         m.id_number AS "idNumber", CASE WHEN ${ACTIVE} THEN m.business_name END AS "businessName",
         t.type, t.amount, to_char(t.transaction_date, 'YYYY-MM-DD') AS date,
         l.principal, l.reference_no AS "loanReference", to_char(l.date_released, 'YYYY-MM-DD') AS "dateReleased",
         r.payment_status AS "paymentStatus", r.amount_due AS "amountDue", to_char(r.due_date, 'YYYY-MM-DD') AS "dueDate",
         r.amount_paid AS "amountPaid", to_char(r.paid_on, 'YYYY-MM-DD') AS "paidOn"
  FROM ph_ucrs.disputes d
  JOIN ph_ucrs.msmes m ON m.user_id = d.msme_id
  LEFT JOIN ph_ucrs.consents c ON c.msme_id = d.msme_id AND c.institution_id = d.institution_id
  LEFT JOIN ph_ucrs.transactions t ON d.record_type = 'transaction' AND t.id = d.record_id
  LEFT JOIN ph_ucrs.repayments r ON d.record_type = 'repayment' AND r.id = d.record_id
  LEFT JOIN ph_ucrs.loans l ON l.id = CASE d.record_type WHEN 'loan' THEN d.record_id ELSE r.loan_id END`;
const DISPUTE_ORDER = "ORDER BY (d.status = 'open') DESC, d.created_at DESC";

export const getDisputesForMsme = (msmeId) => query(`${DISPUTES} WHERE d.msme_id = $1 ${DISPUTE_ORDER}`, [msmeId]);
export const getDisputesForInstitution = (institutionId) =>
  query(`${DISPUTES} WHERE d.institution_id = $1 ${DISPUTE_ORDER}`, [institutionId]);

const CHANGES = `
  SELECT id, record_type AS "recordType", record_id AS "recordId", field, old_value AS before, new_value AS after,
         changed_by AS "changedBy", changed_at AS "changedAt"
  FROM ph_ucrs.record_changes`;

export const getChangesForMsme = (msmeId) => query(`${CHANGES} WHERE msme_id = $1 ORDER BY id DESC`, [msmeId]);
// Only changes to this institution's own records.
export const getChangesForInstitution = (institutionId) =>
  query(`${CHANGES} WHERE institution_id = $1 ORDER BY id DESC`, [institutionId]);

// What an institution has added for a business. Returns null without active consent. This doesn't open the profile.
export async function getSubmissions(institutionId, msmeId) {
  if (!/^[\w-]{1,36}$/.test(msmeId)) return null;
  const [business] = await query(
    `SELECT m.user_id AS id, m.business_name AS name
     FROM ph_ucrs.consents c JOIN ph_ucrs.msmes m ON m.user_id = c.msme_id
     WHERE c.msme_id = $1 AND c.institution_id = $2 AND ${ACTIVE}`,
    [msmeId, institutionId],
  );
  if (!business) return null;
  const [records, loans] = await Promise.all([getRecords(msmeId, institutionId), getLoans(msmeId, institutionId)]);
  return { ...business, records, loans };
}

export const getConsentsForMsme = (msmeId) =>
  query(
    `SELECT c.institution_id AS id, i.name, i.type, i.registration_no AS "registrationNo", u.email,
            ${STATUS} AS status, c.expires_at AS "expiresAt", c.shared
     FROM ph_ucrs.consents c
     JOIN ph_ucrs.institutions i ON i.user_id = c.institution_id
     JOIN ph_ucrs.users u ON u.id = i.user_id
     WHERE c.msme_id = $1 ORDER BY c.requested_at DESC`,
    [msmeId],
  );

export const getProfileViews = (msmeId) =>
  query(
    `SELECT id, institution_name AS name, viewed_at AS "viewedAt" FROM ph_ucrs.profile_views
     WHERE msme_id = $1 ORDER BY id DESC LIMIT 20`,
    [msmeId],
  );

// Without active consent, an institution sees only the ID number it searched for, not the business name.
export const getConsentsForInstitution = (institutionId) =>
  query(
    `SELECT m.user_id AS id, m.id_number AS "idNumber", CASE WHEN ${ACTIVE} THEN m.business_name END AS name,
            ${STATUS} AS status, c.expires_at AS "expiresAt"
     FROM ph_ucrs.consents c JOIN ph_ucrs.msmes m ON m.user_id = c.msme_id
     WHERE c.institution_id = $1 ORDER BY c.requested_at DESC`,
    [institutionId],
  );

// Recording the view also checks consent. If nothing is recorded, nothing is returned.
export async function viewBusiness(institutionId, msmeId) {
  // The ID comes from the page address, so it could be anything.
  if (!/^[\w-]{1,36}$/.test(msmeId)) return null;

  const logged = await query(
    `INSERT INTO ph_ucrs.profile_views (msme_id, institution_name)
     SELECT c.msme_id, i.name
     FROM ph_ucrs.consents c JOIN ph_ucrs.institutions i ON i.user_id = c.institution_id
     WHERE c.msme_id = $1 AND c.institution_id = $2 AND ${ACTIVE}
     RETURNING id`,
    [msmeId, institutionId],
  );
  if (logged.length !== 1) return null;

  const [business] = await query(
    `SELECT m.business_name AS name, m.owner_name AS "ownerName", m.id_type AS "idType", m.id_number AS "idNumber",
            m.industry, m.size, m.years_operating AS "yearsOperating", c.expires_at AS "expiresAt", c.shared
     FROM ph_ucrs.consents c JOIN ph_ucrs.msmes m ON m.user_id = c.msme_id
     WHERE c.msme_id = $1 AND c.institution_id = $2 AND ${ACTIVE}`,
    [msmeId, institutionId],
  );
  return business ? { ...business, ...(await getProfile(msmeId, business.shared)) } : null;
}
