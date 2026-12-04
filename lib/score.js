import { institutionTypes, recordTypes } from "./options.js";

// The group's five criteria, based on the ones CIC lists (not CIC's formula), plus the business's own cash flow records.
// To change the score, edit the values below and update score.test.mjs.
export const GROUPS = {
  history: "Payment history",
  owed: "Amount owed",
  length: "Length of credit history",
  types: "Types of credit",
  newCredit: "New credit",
  business: "Business cash flow",
};
export const WEIGHTS = {
  repayment: 15,
  late: 8,
  missed: 12,
  debt: 12,
  balance: 8,
  length: 10,
  types: 5,
  newCredit: 5,
  cashFlow: 10,
  activity: 5,
  revenue: 5,
  consistency: 5,
};
const GROUP_OF = {
  repayment: "history",
  late: "history",
  missed: "history",
  debt: "owed",
  balance: "owed",
  length: "length",
  types: "types",
  newCredit: "newCredit",
  cashFlow: "business",
  activity: "business",
  revenue: "business",
  consistency: "business",
};
const MIN_MONTHS = 3; // completed months with records needed for a score
const RECENT_MISS = 4; // points lost for each payment missed in the last 6 months
const OLDER_MISS = 2; // points lost for each older missed payment
const FULL_CASH_FLOW = 0.2; // share of income left after expenses that earns full points
const LOW_DEBT = 1; // debt up to this many months of income earns full points
const HIGH_DEBT = 6; // debt of at least this many months of income earns none
const FULL_ACTIVITY = 10; // records each month that earn full points
const FULL_LENGTH = 24; // months since the oldest loan was released that earn full points
const FULL_TYPES = 3; // kinds of lender that earn full points
const FREE_NEW_LOANS = 1; // loans opened in the last 12 months that cost nothing
const NEW_LOAN_COST = 1 / 3; // share of the points lost for each loan beyond that

const LABELS = {
  repayment: "Repayment of loans",
  late: "Late payments",
  missed: "Missed payments",
  cashFlow: "Monthly cash flow",
  debt: "Total outstanding debt",
  balance: "Share of loans still unpaid",
  length: "Age of oldest loan",
  types: "Kinds of lenders",
  newCredit: "Loans opened in the last 12 months",
  activity: "Business activity",
  revenue: "Steady sales",
  consistency: "Matching records",
};

const TIPS = {
  repayment: "Pay each loan installment, and check that the lender has recorded it.",
  late: "Pay installments on or before the due date.",
  missed: "Catch up on missed installments. If you've already paid one, dispute the record.",
  cashFlow: "Try to keep at least 20% of your monthly income after expenses.",
  debt: "Reduce your debt before taking on more. Lower debt compared with monthly income earns more points.",
  balance: "Pay down your loans. The less that's left to pay, the more points.",
  length: "A longer record of repaying loans earns more points. It builds with time.",
  types: "A mix of lender types, such as a bank and a digital lender, earns a few points. Don't borrow just to raise your score.",
  newCredit: "Opening several loans in a short time lowers this. Space out new borrowing.",
  activity: "Record your income and expenses throughout each month.",
  revenue: "Record all your sales every month, so the months without records don't count as zero.",
  consistency: "Check that your records match your institutions' records. Follow up on any open disputes.",
};

export function gradeFor(value) {
  if (value >= 80) return { grade: "A", label: "Strong" };
  if (value >= 65) return { grade: "B", label: "Good" };
  if (value >= 50) return { grade: "C", label: "Fair" };
  return { grade: "D", label: "Building" };
}

// Separate from the score. Shows how much of the information both sides support.
export function reliabilityFor(verified, total) {
  const percent = total ? Math.round((verified / total) * 100) : 0;
  return { percent, label: percent >= 70 ? "High" : percent >= 40 ? "Medium" : "Low" };
}

const sum = (list) => list.reduce((total, n) => total + n, 0);
const between = (n, low, high) => Math.min(high, Math.max(low, n));
const round = (n) => Math.round(n * 10) / 10;
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function monthsBefore(date, months) {
  const [year, month, day] = date.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month - months, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 - months, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

// transactions: { date, type, amount }, with each matched pair counted once
// installments: { dueDate, status, lender }, only from loans reported by institutions
// outstanding: unpaid installments on every loan, including loans reported by the MSME
// comparisons: how many of the MSME's own records agree or disagree with an institution's
// loans: every loan, as { released, type, due, unpaid }, where due and unpaid are the amounts on its installments.
//   released is null when the business hasn't shared its loan details.
// hidden: { income, expenses } is true for what the business hasn't shared. A factor that needs it is left out.
export function calculateScore({ today, transactions, installments, outstanding, comparisons, loans = [], hidden = {} }) {
  const thisMonth = today.slice(0, 7);
  // This month isn't finished, so it would unfairly lower the averages.
  const last12 = Array.from({ length: 12 }, (_, i) => monthsBefore(`${thisMonth}-01`, 12 - i).slice(0, 7));
  const recent = transactions.filter((t) => last12.includes(t.date.slice(0, 7)));
  const active = new Set(recent.map((t) => t.date.slice(0, 7)));
  const due = installments.filter((i) => i.status !== "pending" && i.dueDate > monthsBefore(today, 12) && i.dueDate <= today);
  const limitedHistory = due.length === 0;

  const noScore = (reason) => ({ value: null, reason, limitedHistory, factors: [], groups: [], tips: [] });
  if (hidden.income && hidden.expenses) return noScore("A score needs the business's income or expense records, and it hasn't shared them.");
  if (active.size < MIN_MONTHS) {
    return noScore(
      `A score needs records from at least ${MIN_MONTHS} completed months. There ${active.size === 1 ? "is" : "are"} ${active.size} so far. This month will count once it ends.`,
    );
  }

  // Starts at the first month with records. Later months without records count as zero.
  const months = last12.slice(last12.findIndex((m) => active.has(m)));
  const totalFor = (month, matches) => sum(recent.filter((t) => t.date.startsWith(month) && matches(t.type)).map((t) => t.amount));
  const income = months.map((m) => totalFor(m, (type) => recordTypes[type].kind === "income"));
  const expenses = months.map((m) => totalFor(m, (type) => recordTypes[type].kind === "expense"));
  const sales = months.map((m) => totalFor(m, (type) => type === "sales"));
  const averageIncome = sum(income) / months.length;
  const averageSales = sum(sales) / months.length;

  const paid = due.filter((i) => i.status !== "missed");
  const late = due.filter((i) => i.status === "paid_late");
  const missed = due.filter((i) => i.status === "missed");
  const recentMissed = missed.filter((i) => i.dueDate > monthsBefore(today, 6));
  const missedLenders = [...new Set(missed.map((i) => i.lender))].join(", ");

  const margin = averageIncome > 0 ? (sum(income) - sum(expenses)) / sum(income) : 0;
  const debtMonths = outstanding === 0 ? 0 : averageIncome > 0 ? outstanding / averageIncome : Infinity;
  const perMonth = recent.length / months.length;
  const spread = Math.sqrt(sum(sales.map((s) => (s - averageSales) ** 2)) / months.length);
  const variation = averageSales > 0 ? spread / averageSales : 1;
  const compared = comparisons.verified + comparisons.disputed;

  const noLoanRecords = "Not measured: no loans have been recorded.";
  const borrowed = sum(loans.map((l) => l.due));
  const unpaid = sum(loans.map((l) => l.unpaid));
  const dated = loans.filter((l) => l.released);
  const oldest = dated.map((l) => l.released).sort()[0];
  const ageMonths = oldest ? Math.max(0, (Date.parse(today) - Date.parse(oldest)) / (365.25 / 12 * 86_400_000)) : 0;
  const kinds = [...new Set(loans.map((l) => institutionTypes[l.type] ?? institutionTypes.other))];
  const opened = dated.filter((l) => l.released > monthsBefore(today, 12) && l.released <= today).length;

  const notShared = (what) => [null, `Not measured: the business hasn't shared ${what}.`];
  const noLoans = "Not measured: no lender has reported a paid or missed installment in the last 12 months.";
  // Each share is from 0 to 1. Null means it can't be measured, so it's left out.
  const shares = {
    repayment: limitedHistory ? [null, noLoans] : [paid.length / due.length, `${paid.length} of ${plural(due.length, "reported installment")} paid.`],
    late: limitedHistory
      ? [null, noLoans]
      : [paid.length ? 1 - late.length / paid.length : 0, paid.length ? `${late.length} of ${plural(paid.length, "payment")} made late.` : "No payments made yet."],
    missed: limitedHistory
      ? [null, noLoans]
      : [
          1 - (recentMissed.length * RECENT_MISS + (missed.length - recentMissed.length) * OLDER_MISS) / WEIGHTS.missed,
          missed.length ? `${plural(missed.length, "missed installment")} with ${missedLenders}.` : "No missed installments.",
        ],
    balance: loans.length === 0 || borrowed === 0
      ? [null, noLoanRecords]
      : [1 - unpaid / borrowed, `${Math.round((unpaid / borrowed) * 100)}% of the amount due on your loans is still unpaid.`],
    length: loans.length === 0
      ? [null, noLoanRecords]
      : dated.length === 0
      ? notShared("when its loans were released")
      : [ageMonths / FULL_LENGTH, `Your oldest loan was released ${plural(Math.floor(ageMonths), "month")} ago.`],
    types: loans.length === 0
      ? [null, noLoanRecords]
      : [kinds.length / FULL_TYPES, `Loans from ${plural(kinds.length, "kind")} of lender: ${kinds.join(", ")}.`],
    newCredit: loans.length === 0
      ? [null, noLoanRecords]
      : dated.length === 0
      ? notShared("when its loans were released")
      : [1 - (Math.max(0, opened - FREE_NEW_LOANS) * NEW_LOAN_COST), `${plural(opened, "loan")} opened in the last 12 months.`],
    cashFlow: hidden.income || hidden.expenses ? notShared("both income and expenses") : [margin / FULL_CASH_FLOW, averageIncome > 0 ? `${Math.round(margin * 100)}% of income is left after expenses.` : "No income recorded."],
    debt: hidden.income ? notShared("income") : [
      (HIGH_DEBT - debtMonths) / (HIGH_DEBT - LOW_DEBT),
      outstanding === 0 ? "No unpaid debt recorded." : averageIncome > 0 ? `Debt equals ${plural(round(debtMonths), "month")} of average income.` : "There is unpaid debt, but no income recorded.",
    ],
    activity: hidden.income || hidden.expenses ? notShared("both income and expenses") : [perMonth / FULL_ACTIVITY, `An average of ${plural(round(perMonth), "record")} each month.`],
    revenue: hidden.income ? notShared("income") : [1 - variation, averageSales > 0 ? `Monthly sales usually vary by about ${Math.round(variation * 100)}%.` : "No sales recorded."],
    consistency: compared
      ? [comparisons.verified / compared, `${comparisons.verified} of ${plural(compared, "compared record")} agree with an institution's records.`]
      : [null, "Not measured: no records from the two sides have been compared yet."],
  };

  const factors = Object.entries(shares).map(([key, [share, explanation]]) => ({
    key,
    label: LABELS[key],
    group: GROUP_OF[key],
    max: WEIGHTS[key],
    points: share === null ? null : round(between(share, 0, 1) * WEIGHTS[key]),
    explanation,
  }));
  const measured = factors.filter((f) => f.points !== null);
  const value = Math.round((sum(measured.map((f) => f.points)) / sum(measured.map((f) => f.max))) * 100);

  // Starts with the factors where the most points can be gained.
  const tips = measured
    .filter((f) => f.points < f.max)
    .sort((a, b) => b.max - b.points - (a.max - a.points))
    .slice(0, 3)
    .map((f) => TIPS[f.key]);
  if (tips.length < 2) tips.push("Keep adding records every month, so your score stays up to date.");
  if (tips.length < 2) tips.push("Review what institutions report, and dispute anything that's wrong.");

  // Each criterion with its points, counting only the factors that could be measured.
  const groups = Object.entries(GROUPS).map(([key, label]) => {
    const own = measured.filter((f) => f.group === key);
    return { key, label, max: sum(own.map((f) => f.max)), points: own.length ? round(sum(own.map((f) => f.points))) : null };
  });

  return { value, ...gradeFor(value), limitedHistory, factors, groups, tips };
}
