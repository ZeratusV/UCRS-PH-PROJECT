import { comparePayment } from "./matching.js";
import { calculateScore, reliabilityFor } from "./score.js";

const isPaid = (item) => item.status === "paid_on_time" || item.status === "paid_late";

// True or false when the MSME's payment can be compared with the lender's. Otherwise null.
// Disputing a payment doesn't change this, so a dispute alone never changes the score.
function paymentAgrees(item) {
  const result = comparePayment(item);
  if (result === null) return null;
  return item.verification === "Verified" || result === "match";
}

// Combines both sides' records. Matched copies are left out of records and loans, so nothing counts twice.
// "pairs" has the status of each of the MSME's matched copies.
// "hidden" is { income, expenses } for what the business hasn't shared, so the score leaves those factors out.
export function buildProfile({ today, records, loans, pairs, hidden = {} }) {
  const reportedLoans = loans.filter((l) => l.source === "institution");
  const installments = reportedLoans.flatMap((l) => l.installments.map((item) => ({ ...item, lender: l.lender })));
  const reported = installments.filter((item) => item.status !== "pending");
  const outstanding = loans
    .flatMap((l) => l.installments)
    .filter((item) => !isPaid(item))
    .reduce((total, item) => total + item.amountDue, 0);

  const agreements = [...pairs.map((status) => status === "verified"), ...reported.map(paymentAgrees).filter((agrees) => agrees !== null)];
  const verifiedPairs = agreements.filter(Boolean).length;

  const checked = [...records, ...loans, ...reported];
  const verified = checked.filter((item) => item.verification === "Verified").length;

  // Groups by account as well as name, because two institutions could use the same name.
  const lenders = new Map();
  for (const loan of reportedLoans) {
    const key = `${loan.institutionId}:${loan.lender}`;
    const row = lenders.get(key) ?? { lender: loan.lender, onTime: 0, late: 0, missed: 0, upcoming: 0 };
    for (const { status } of loan.installments) {
      row[{ paid_on_time: "onTime", paid_late: "late", missed: "missed", pending: "upcoming" }[status]] += 1;
    }
    lenders.set(key, row);
  }

  const sources = new Map();
  const addSource = (item, name, count = 1) => {
    const own = item.source === "self";
    const key = own ? "self" : `${item.institutionId}:${name}`;
    const row = sources.get(key) ?? { name: own ? "The business" : name, count: 0 };
    row.count += count;
    sources.set(key, row);
  };
  for (const record of records) addSource(record, record.sourceName);
  for (const loan of loans) addSource(loan, loan.lender, 1 + loan.installments.filter((item) => item.status !== "pending").length);

  return {
    records,
    loans,
    outstanding,
    lenders: [...lenders.values()],
    sources: [...sources.values()],
    reliability: { ...reliabilityFor(verified, checked.length), verified, total: checked.length },
    score: calculateScore({
      today,
      transactions: records,
      installments,
      outstanding,
      loans: loans.map((l) => ({
        released: l.dateReleased,
        type: l.lenderType ?? "other",
        due: l.installments.reduce((total, item) => total + item.amountDue, 0),
        unpaid: l.installments.filter((item) => !isPaid(item)).reduce((total, item) => total + item.amountDue, 0),
      })),
      comparisons: { verified: verifiedPairs, disputed: agreements.length - verifiedPairs },
      hidden,
    }),
  };
}

// Everything institutions have reported that the MSME can confirm or dispute, newest first.
export function recordsToReview(records, loans) {
  const reportedLoans = loans.filter((l) => l.source === "institution");
  return [
    ...records
      .filter((r) => r.source === "institution")
      .map((r) => ({ ...r, recordType: "transaction", lender: r.sourceName })),
    ...reportedLoans.map((l) => ({ ...l, recordType: "loan", date: l.dateReleased })),
    ...reportedLoans.flatMap((l) =>
      l.installments
        .filter((item) => item.status !== "pending")
        .map((item) => ({
          ...item,
          recordType: "repayment",
          date: item.dueDate,
          lender: l.lender,
          institutionId: l.institutionId,
          referenceNo: l.referenceNo,
        })),
    ),
  ].sort((a, b) => b.date.localeCompare(a.date));
}

// "5000" and "5000.00" are the same amount. Dates and words are compared as text.
const isSame = (a, b) => a === b || (Boolean(a) && Boolean(b) && Number(a) === Number(b));

// Lists only the values that changed, for the change history.
export function changedFields(before, after) {
  return Object.keys(after)
    .filter((field) => !isSame(before[field], after[field]))
    .map((field) => ({ field, before: before[field], after: after[field] }));
}
