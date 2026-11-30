import { recordTypes } from "./options.js";

// DRAFT: the group chose these eight factors, but still needs to approve the points and limits.
// To change the score, edit the values below and update score.test.mjs.
export const WEIGHTS = {
  repayment: 20,
  late: 10,
  missed: 15,
  cashFlow: 15,
  debt: 15,
  activity: 10,
  revenue: 10,
  consistency: 5,
};
const MIN_MONTHS = 3; // completed months with records needed for a score
const RECENT_MISS = 5; // points lost for each payment missed in the last 6 months
const OLDER_MISS = 3; // points lost for each older missed payment
const FULL_CASH_FLOW = 0.2; // share of income left after expenses that earns full points
const LOW_DEBT = 1; // debt up to this many months of income earns full points
const HIGH_DEBT = 6; // debt of at least this many months of income earns none
const FULL_ACTIVITY = 10; // records each month that earn full points

const LABELS = {
  repayment: "Repayment of loans",
  late: "Late payments",
  missed: "Missed payments",
  cashFlow: "Monthly cash flow",
  debt: "Total outstanding debt",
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
export function calculateScore({ today, transactions, installments, outstanding, comparisons }) {
  const thisMonth = today.slice(0, 7);
  // This month isn't finished, so it would unfairly lower the averages.
  const last12 = Array.from({ length: 12 }, (_, i) => monthsBefore(`${thisMonth}-01`, 12 - i).slice(0, 7));
  const recent = transactions.filter((t) => last12.includes(t.date.slice(0, 7)));
  const active = new Set(recent.map((t) => t.date.slice(0, 7)));
  const due = installments.filter((i) => i.status !== "pending" && i.dueDate > monthsBefore(today, 12) && i.dueDate <= today);
  const limitedHistory = due.length === 0;

  if (active.size < MIN_MONTHS) {
    return {
      value: null,
      reason: `A score needs records from at least ${MIN_MONTHS} completed months. There ${active.size === 1 ? "is" : "are"} ${active.size} so far. This month will count once it ends.`,
      limitedHistory,
      factors: [],
      tips: [],
    };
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
    cashFlow: [margin / FULL_CASH_FLOW, averageIncome > 0 ? `${Math.round(margin * 100)}% of income is left after expenses.` : "No income recorded."],
    debt: [
      (HIGH_DEBT - debtMonths) / (HIGH_DEBT - LOW_DEBT),
      outstanding === 0 ? "No unpaid debt recorded." : averageIncome > 0 ? `Debt equals ${plural(round(debtMonths), "month")} of average income.` : "There is unpaid debt, but no income recorded.",
    ],
    activity: [perMonth / FULL_ACTIVITY, `An average of ${plural(round(perMonth), "record")} each month.`],
    revenue: [1 - variation, averageSales > 0 ? `Monthly sales usually vary by about ${Math.round(variation * 100)}%.` : "No sales recorded."],
    consistency: compared
      ? [comparisons.verified / compared, `${comparisons.verified} of ${plural(compared, "compared record")} agree with an institution's records.`]
      : [null, "Not measured: no records from the two sides have been compared yet."],
  };

  const factors = Object.entries(shares).map(([key, [share, explanation]]) => ({
    key,
    label: LABELS[key],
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

  return { value, ...gradeFor(value), limitedHistory, factors, tips };
}
