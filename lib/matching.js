// Matching rules from PLAN.md. They only compare values and don't change the database.

const DAYS = 3;
const PERCENT = 5;

const daysApart = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000;
const centavos = (amount) => Math.round(Number(amount) * 100);

export const datesMatch = (a, b) => daysApart(a, b) <= DAYS;
// Uses whole centavos, so decimal rounding can't change a result at exactly 5%.
const amountsMatch = (own, theirs) => Math.abs(centavos(own) - centavos(theirs)) * 100 <= centavos(theirs) * PERCENT;

const detailsMatch = (own, theirs) => own.type === theirs.type && datesMatch(own.date, theirs.date) && amountsMatch(own.amount, theirs.amount);

// "own" is the MSME's record and "theirs" is the institution's. Each record is used only once.
export function pairTransactions(ownRecords, theirRecords) {
  const candidates = [];
  for (const own of ownRecords) {
    for (const theirs of theirRecords) {
      const sameReference = own.referenceNo !== "" && own.referenceNo === theirs.referenceNo;
      const differentReference = own.referenceNo !== "" && theirs.referenceNo !== "" && !sameReference;
      const result = detailsMatch(own, theirs) ? "match" : "conflict";
      // Without a shared reference number, different details just mean these are separate records.
      if (differentReference || (!sameReference && result === "conflict")) continue;
      candidates.push({
        own,
        theirs,
        result,
        sameReference,
        days: daysApart(own.date, theirs.date),
        gap: Math.abs(centavos(own.amount) - centavos(theirs.amount)),
      });
    }
  }
  candidates.sort((a, b) => b.sameReference - a.sameReference || a.days - b.days || a.gap - b.gap);

  const used = new Set();
  return candidates.filter(({ own, theirs }) => {
    if (used.has(own) || used.has(theirs)) return false;
    used.add(own).add(theirs);
    return true;
  });
}

// Only called for loans with the same lender and reference number.
export const compareLoans = (own, theirs) =>
  datesMatch(own.dateReleased, theirs.dateReleased) && amountsMatch(own.principal, theirs.principal) ? "match" : "conflict";

// Compares the MSME's payment claim with the lender's report. Null means one of them is still missing.
export function comparePayment({ status, paidOn, amountPaid, claimedPaidOn, claimedAmount }) {
  if (!claimedPaidOn || status === "pending") return null;
  if (status === "missed") return "conflict";
  return datesMatch(claimedPaidOn, paidOn) && amountsMatch(claimedAmount, amountPaid) ? "match" : "conflict";
}
