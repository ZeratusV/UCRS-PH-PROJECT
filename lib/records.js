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

// An institution checks a submission, which is one month of an MSME's own records, all at once.
// outcome is "verified" or "unable". The records keep everything the MSME reported. Only their status changes, and an
// unverified record keeps the institution's reason, so nothing is hidden or overwritten.
export function reviewSubmission(state, submissionId, outcome, reason, asOf) {
  const submission = state.submissions.find((s) => s.id === submissionId);
  if (submission?.status !== "Being verified") return state;
  const note = reason.trim();
  if (outcome === "unable" && !note) return state;
  const status = outcome === "verified" ? "Verified" : "Unable to verify";
  const review = { by: submission.verifier, date: asOf, reason: outcome === "unable" ? note : "" };
  return {
    ...state,
    submissions: state.submissions.map((s) => (s.id === submissionId ? { ...s, status, reason: review.reason, reviewed: asOf } : s)),
    records: state.records.map((r) => (r.submissionId === submissionId ? { ...r, verification: status, review } : r)),
  };
}

function nextMonth(yearMonth) {
  const [year, month] = yearMonth.split("-").map(Number);
  return month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, "0")}`;
}

// Loan money and repayments are left out, so borrowing never looks like income.
// Months without records show as zero, so the chart doesn't skip them.
export function monthlyCashFlow(records) {
  const months = {};
  for (const { date, kind, amount } of records) {
    if (kind !== "income" && kind !== "expense") continue;
    const month = date.slice(0, 7);
    months[month] ??= { month, income: 0, expenses: 0, net: 0 };
    months[month][kind === "income" ? "income" : "expenses"] += amount;
    months[month].net += kind === "income" ? amount : -amount;
  }
  const used = Object.keys(months).sort();
  const rows = [];
  for (let month = used[0]; month && month <= used.at(-1); month = nextMonth(month)) {
    rows.push(months[month] ?? { month, income: 0, expenses: 0, net: 0 });
  }
  return rows;
}

// The chart has four equal steps. This picks a round size that fits the largest amount.
export function chartStep(largest) {
  if (largest <= 0) return 1;
  const exact = largest / 4;
  const power = 10 ** Math.floor(Math.log10(exact));
  return [1, 2.5, 5, 10].map((n) => n * power).find((step) => step >= exact);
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
