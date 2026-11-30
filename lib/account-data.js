import { query } from "./db";
import { recordTypes } from "./options";

// "Today" in the Philippines. The server's own clock uses UTC.
export const todayInManila = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());

// Consent counts only if it was approved and hasn't ended. Every access check uses this.
const ACTIVE = "c.status = 'granted' AND c.expires_at > UTC_TIMESTAMP()";
// An approved consent shows as expired once its end date passes.
const STATUS = "CASE WHEN c.status = 'granted' AND c.expires_at <= UTC_TIMESTAMP() THEN 'expired' ELSE c.status END";

export async function getRecords(msmeId) {
  const rows = await query(
    `SELECT id, transaction_date AS date, type, amount, note FROM transactions
     WHERE msme_id = ? ORDER BY transaction_date DESC, created_at DESC, id`,
    [msmeId],
  );
  return rows.map(({ id, date, type, amount, note }) => ({
    id,
    date,
    kind: recordTypes[type].kind,
    category: recordTypes[type].label,
    description: note || recordTypes[type].label,
    amount: Number(amount),
    institutionId: null,
    verification: "Self-reported",
  }));
}

export const getConsentsForMsme = (msmeId) =>
  query(
    `SELECT c.institution_id AS id, i.name, i.type, i.registration_no AS registrationNo, u.email,
            ${STATUS} AS status, c.requested_at AS requestedAt, c.expires_at AS expiresAt
     FROM consents c
     JOIN institutions i ON i.user_id = c.institution_id
     JOIN users u ON u.id = i.user_id
     WHERE c.msme_id = ? ORDER BY c.requested_at DESC`,
    [msmeId],
  );

export const getProfileViews = (msmeId) =>
  query("SELECT id, institution_name AS name, viewed_at AS viewedAt FROM profile_views WHERE msme_id = ? ORDER BY id DESC LIMIT 20", [msmeId]);

// Without active consent, an institution sees only the ID number it searched for, not the business name.
export const getConsentsForInstitution = (institutionId) =>
  query(
    `SELECT m.user_id AS id, m.id_number AS idNumber, CASE WHEN ${ACTIVE} THEN m.business_name END AS name,
            ${STATUS} AS status, c.expires_at AS expiresAt
     FROM consents c JOIN msmes m ON m.user_id = c.msme_id
     WHERE c.institution_id = ? ORDER BY c.requested_at DESC`,
    [institutionId],
  );

// Recording the view also checks consent. If nothing is recorded, nothing is returned.
export async function viewBusiness(institutionId, msmeId) {
  const logged = await query(
    `INSERT INTO profile_views (msme_id, institution_name, viewed_at)
     SELECT c.msme_id, i.name, UTC_TIMESTAMP()
     FROM consents c JOIN institutions i ON i.user_id = c.institution_id
     WHERE c.msme_id = ? AND c.institution_id = ? AND ${ACTIVE}`,
    [msmeId, institutionId],
  );
  if (logged.affectedRows !== 1) return null;

  const [business] = await query(
    `SELECT m.business_name AS name, m.owner_name AS ownerName, m.id_type AS idType, m.id_number AS idNumber,
            m.industry, m.size, m.years_operating AS yearsOperating, c.expires_at AS expiresAt
     FROM consents c JOIN msmes m ON m.user_id = c.msme_id
     WHERE c.msme_id = ? AND c.institution_id = ? AND ${ACTIVE}`,
    [msmeId, institutionId],
  );
  return business ? { ...business, records: await getRecords(msmeId) } : null;
}
