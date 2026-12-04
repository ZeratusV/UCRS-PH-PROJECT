import test from "node:test";
import assert from "node:assert/strict";
import { calculateScore, GROUPS, gradeFor, reliabilityFor, WEIGHTS } from "./score.js";

const today = "2026-11-30";
const months = ["2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10"];
// Each month has 10 records: 100,000 in sales and 60,000 in expenses.
const steady = months.flatMap((m) => [
  ...Array.from({ length: 5 }, (_, i) => ({ date: `${m}-0${i + 1}`, type: "sales", amount: 20000 })),
  ...Array.from({ length: 5 }, (_, i) => ({ date: `${m}-1${i + 1}`, type: "inventory", amount: 12000 })),
]);
const item = (dueDate, status, lender = "Lender A") => ({ dueDate, status, lender });
const good = ["2026-08-15", "2026-09-15", "2026-10-15", "2026-11-15"].map((d) => item(d, "paid_on_time"));
// Three paid-off loans from different kinds of lender. The oldest was released more than 24 months ago.
const loan = (released, type, due = 40000, unpaid = 0) => ({ released, type, due, unpaid });
const loans = [loan("2024-06-01", "bank"), loan("2025-03-01", "digital_lender"), loan("2025-09-01", "fintech_ewallet")];
const base = { today, transactions: steady, installments: good, outstanding: 0, comparisons: { verified: 2, disputed: 0 }, loans };
const points = (result, key) => result.factors.find((f) => f.key === key).points;

test("the weights add up to 100 and follow the group's five criteria plus cash flow", () => {
  assert.equal(Object.values(WEIGHTS).reduce((a, b) => a + b), 100);
  const result = calculateScore(base);
  const byGroup = Object.fromEntries(result.groups.map((g) => [g.key, g.max]));
  assert.deepEqual(byGroup, { history: 35, owed: 20, length: 10, types: 5, newCredit: 5, business: 25 });
  assert.deepEqual(result.groups.map((g) => g.label), Object.values(GROUPS));
});

test("grades change at 80, 65 and 50", () => {
  const letters = [100, 80, 79, 65, 64, 50, 49, 0].map((n) => gradeFor(n).grade);
  assert.deepEqual(letters, ["A", "A", "B", "B", "C", "C", "D", "D"]);
});

test("a perfect record scores 100", () => {
  const result = calculateScore(base);
  assert.equal(result.value, 100);
  assert.equal(result.grade, "A");
  assert.equal(result.limitedHistory, false);
  assert.ok(result.factors.every((f) => f.points === f.max && f.explanation));
});

test("there is no score before three completed months, and this month doesn't count yet", () => {
  for (const transactions of [[], steady.filter((t) => t.date >= "2026-09"), [...steady.filter((t) => t.date >= "2026-09"), { date: "2026-11-02", type: "sales", amount: 1 }]]) {
    const result = calculateScore({ ...base, transactions });
    assert.equal(result.value, null);
    assert.match(result.reason, /3 completed months/);
  }
  assert.ok(calculateScore({ ...base, transactions: steady.filter((t) => t.date >= "2026-08") }).value !== null);
});

test("missed payments cost more when they're recent, and can't go below zero", () => {
  const missed = (...dates) => points(calculateScore({ ...base, installments: [...good, ...dates.map((d) => item(d, "missed"))] }), "missed");
  assert.equal(missed("2026-07-15"), 8);
  assert.equal(missed("2026-02-15"), 10);
  assert.equal(missed("2026-06-15", "2026-07-15", "2026-08-20", "2026-09-20"), 0);
});

test("late payments affect their own factor, but still count as paid", () => {
  const result = calculateScore({ ...base, installments: [...good.slice(0, 3), item("2026-11-15", "paid_late")] });
  assert.equal(points(result, "repayment"), 15);
  assert.equal(points(result, "late"), 6);
});

test("someone who has never paid gets nothing for paying on time", () => {
  const result = calculateScore({ ...base, installments: [item("2026-10-15", "missed"), item("2026-11-15", "missed")] });
  assert.equal(points(result, "repayment"), 0);
  assert.equal(points(result, "late"), 0);
});

test("installments that aren't due or reported yet don't affect repayment", () => {
  const result = calculateScore({ ...base, installments: [...good, item("2026-12-15", "pending"), item("2026-11-20", "pending")] });
  assert.equal(result.value, 100);
});

test("a business with no loan history still gets a score, with a label", () => {
  const none = { ...base, installments: [], loans: [], comparisons: { verified: 0, disputed: 0 } };
  const result = calculateScore(none);
  assert.equal(result.value, 100);
  assert.equal(result.limitedHistory, true);
  assert.deepEqual(
    result.factors.filter((f) => f.points === null).map((f) => f.key),
    ["repayment", "late", "missed", "balance", "length", "types", "newCredit", "consistency"],
  );
  const weaker = calculateScore({ ...none, outstanding: 600000 });
  assert.equal(weaker.value, 63); // 20 of the 32 points that could be measured
});

test("debt is scored from one to six months of income", () => {
  const debt = (outstanding) => points(calculateScore({ ...base, outstanding }), "debt");
  assert.deepEqual([0, 100000, 350000, 600000, 900000].map(debt), [12, 12, 6, 0, 0]);
  const noIncome = steady.filter((t) => t.type !== "sales");
  assert.equal(points(calculateScore({ ...base, transactions: noIncome, outstanding: 1 }), "debt"), 0);
});

test("cash flow gets full points at 20% left over, and none at a loss", () => {
  const spend = (amount) => points(calculateScore({ ...base, transactions: steady.map((t) => (t.type === "inventory" ? { ...t, amount } : t)) }), "cashFlow");
  assert.deepEqual([16000, 18000, 20000, 25000].map(spend), [10, 5, 0, 0]);
});

test("months without sales lower the consistency and activity points", () => {
  const gap = calculateScore({ ...base, transactions: steady.filter((t) => !t.date.startsWith("2026-07")) });
  assert.ok(points(gap, "revenue") < 3.5, `revenue ${points(gap, "revenue")}`);
  assert.equal(points(gap, "activity"), 4.2);
});

test("only the last 12 completed months count", () => {
  const old = Array.from({ length: 50 }, () => ({ date: "2024-01-01", type: "other_expense", amount: 900000 }));
  const result = calculateScore({ ...base, transactions: [...old, ...steady] });
  assert.equal(points(result, "cashFlow"), 10);
  assert.equal(calculateScore({ ...base, installments: [...good, item("2025-11-29", "missed")] }).value, 100);
});

test("disputed declarations lower consistency, and tips name the lender", () => {
  const result = calculateScore({ ...base, comparisons: { verified: 1, disputed: 1 }, installments: [...good, item("2026-10-20", "missed", "Bayan Lending")] });
  assert.equal(points(result, "consistency"), 2.5);
  assert.match(result.factors.find((f) => f.key === "missed").explanation, /Bayan Lending/);
  assert.ok(result.tips.length >= 2 && result.tips.length <= 3);
});

test("the share of loans still unpaid lowers the amount owed points", () => {
  const owed = (unpaid) => points(calculateScore({ ...base, loans: [loan("2024-06-01", "bank", 40000, unpaid), loans[1], loans[2]] }), "balance");
  assert.deepEqual([0, 30000, 120000].map(owed), [8, 6, 0]);
});

test("the age of the oldest loan earns full points at 24 months", () => {
  const age = (released) => points(calculateScore({ ...base, loans: [loan(released, "bank")] }), "length");
  assert.equal(age("2024-11-30"), 10);
  assert.equal(age("2025-11-30"), 5);
  assert.equal(age("2026-11-30"), 0);
});

test("a mix of lender types earns more, with a limit of three", () => {
  const types = (...list) => points(calculateScore({ ...base, loans: list.map((t) => loan("2024-06-01", t)) }), "types");
  assert.deepEqual([types("bank"), types("bank", "bank"), types("bank", "gocc"), types("bank", "gocc", "other", "digital_lender")], [1.7, 1.7, 3.3, 5]);
});

test("one new loan in a year costs nothing, and each more costs a third", () => {
  const fresh = (count) =>
    points(calculateScore({ ...base, loans: [loans[0], ...Array.from({ length: count }, () => loan("2026-06-15", "bank"))] }), "newCredit");
  assert.deepEqual([0, 1, 2, 3, 5].map(fresh), [5, 5, 3.3, 1.7, 0]);
});

test("loans from no lender at all are left out, so a business can't gain points from them", () => {
  const result = calculateScore({ ...base, loans: [] });
  for (const key of ["balance", "length", "types", "newCredit"]) assert.equal(points(result, key), null);
  assert.equal(result.groups.find((g) => g.key === "length").points, null);
});

test("the reliability badge shows how many records are verified", () => {
  assert.deepEqual([[0, 0], [1, 10], [4, 10], [7, 10]].map(([v, t]) => reliabilityFor(v, t).label), ["Low", "Low", "Medium", "High"]);
});

test("without income, the factors that need it are left out and the rest are scaled", () => {
  const expensesOnly = steady.filter((t) => t.type === "inventory");
  const result = calculateScore({ ...base, transactions: expensesOnly, hidden: { income: true } });
  for (const key of ["cashFlow", "debt", "activity", "revenue"]) assert.equal(points(result, key), null, key);
  assert.match(result.factors.find((f) => f.key === "debt").explanation, /hasn't shared income/);
  assert.equal(result.value, 100);
});

test("without expenses, cash flow and activity are left out but debt and sales still count", () => {
  const incomeOnly = steady.filter((t) => t.type === "sales");
  const result = calculateScore({ ...base, transactions: incomeOnly, hidden: { expenses: true } });
  for (const key of ["cashFlow", "activity"]) assert.equal(points(result, key), null, key);
  for (const key of ["debt", "revenue"]) assert.notEqual(points(result, key), null, key);
});

test("with neither income nor expenses shared, there is no score and the reason says why", () => {
  const result = calculateScore({ ...base, transactions: [], hidden: { income: true, expenses: true } });
  assert.equal(result.value, null);
  assert.match(result.reason, /hasn't shared them/);
});

test("loans without release dates leave out the loan age and new credit factors, not score them as zero", () => {
  const undated = loans.map((l) => ({ ...l, released: null }));
  const result = calculateScore({ ...base, loans: undated });
  assert.equal(points(result, "length"), null);
  assert.equal(points(result, "newCredit"), null);
  assert.equal(points(result, "balance"), WEIGHTS.balance);
  assert.equal(result.value, 100);
});
