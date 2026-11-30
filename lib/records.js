// The rules behind the demo. Each function returns new data and never edits its input.

const EXPIRING_SOON_DAYS = 60;

// shortcut: only missed installments can be disputed, extend when institutions can correct other fields
export function canDispute(record) {
  return record.payment === "Missed" && record.verification === "Institution-reported";
}

const replaceRecord = (records, updated) => records.map((r) => (r.id === updated.id ? updated : r));

export function openDispute(state, recordId, reason) {
  const record = state.records.find((r) => r.id === recordId);
  if (!record || !canDispute(record) || !reason.trim()) return state;
  const updated = { ...record, verification: "Disputed", dispute: { reason: reason.trim(), status: "open" } };
  return { ...state, records: replaceRecord(state.records, updated) };
}

// outcome is "corrected" (the payment was made) or "kept" (the record stands, with a note saying why).
export function resolveDispute(state, recordId, outcome, note) {
  const record = state.records.find((r) => r.id === recordId);
  if (record?.dispute?.status !== "open") return state;
  const dispute = { ...record.dispute, status: outcome, note: note.trim() };

  if (outcome === "kept") {
    if (!dispute.note) return state;
    return { ...state, records: replaceRecord(state.records, { ...record, dispute }) };
  }

  // shortcut: the new score is a fixed sample value, replace when the group approves a score formula
  const msmes = state.msmes.map((m) =>
    m.id === record.msmeId ? { ...m, previousScore: m.score.value, score: record.scoreAfterCorrection } : m,
  );
  const updated = { ...record, payment: "Paid", verification: "Verified", dispute };
  return { ...state, msmes, records: replaceRecord(state.records, updated) };
}

// Loan money and repayments are left out, so borrowing never looks like income.
export function monthlyCashFlow(records) {
  const months = {};
  for (const { date, kind, amount } of records) {
    if (kind !== "income" && kind !== "expense") continue;
    const month = date.slice(0, 7);
    months[month] ??= { month, income: 0, expenses: 0, net: 0 };
    months[month][kind === "income" ? "income" : "expenses"] += amount;
    months[month].net += kind === "income" ? amount : -amount;
  }
  return Object.values(months).sort((a, b) => a.month.localeCompare(b.month));
}

export function outstandingDebt(records) {
  const unpaid = records.filter((r) => r.kind === "repayment" && r.payment !== "Paid");
  return {
    total: unpaid.reduce((sum, r) => sum + r.amount, 0),
    institutions: new Set(unpaid.map((r) => r.institutionId)).size,
  };
}

export function consentStatus(expires, asOf) {
  const daysLeft = (Date.parse(expires) - Date.parse(asOf)) / 86_400_000;
  if (daysLeft <= 0) return "Expired";
  return daysLeft <= EXPIRING_SOON_DAYS ? "Expiring soon" : "Active";
}
