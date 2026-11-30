import test from "node:test";
import assert from "node:assert/strict";
import { calculateScore, gradeFor, reliabilityFor, WEIGHTS } from "./score.js";

const today = "2026-11-30";
const months = ["2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10"];
// Each month has 10 records: 100,000 in sales and 60,000 in expenses.
const steady = months.flatMap((m) => [
  ...Array.from({ length: 5 }, (_, i) => ({ date: `${m}-0${i + 1}`, type: "sales", amount: 20000 })),
  ...Array.from({ length: 5 }, (_, i) => ({ date: `${m}-1${i + 1}`, type: "inventory", amount: 12000 })),
]);
const item = (dueDate, status, lender = "Lender A") => ({ dueDate, status, lender });
const good = ["2026-08-15", "2026-09-15", "2026-10-15", "2026-11-15"].map((d) => item(d, "paid_on_time"));
const base = { today, transactions: steady, installments: good, outstanding: 0, comparisons: { verified: 2, disputed: 0 } };
const points = (result, key) => result.factors.find((f) => f.key === key).points;

test("the weights match the plan and add up to 100", () => {
  assert.deepEqual(Object.values(WEIGHTS), [20, 10, 15, 15, 15, 10, 10, 5]);
  assert.equal(Object.values(WEIGHTS).reduce((a, b) => a + b), 100);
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
  assert.equal(missed("2026-07-15"), 10);
  assert.equal(missed("2026-02-15"), 12);
  assert.equal(missed("2026-06-15", "2026-07-15", "2026-08-20", "2026-09-20"), 0);
});

test("late payments affect their own factor, but still count as paid", () => {
  const result = calculateScore({ ...base, installments: [...good.slice(0, 3), item("2026-11-15", "paid_late")] });
  assert.equal(points(result, "repayment"), 20);
  assert.equal(points(result, "late"), 7.5);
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
  const result = calculateScore({ ...base, installments: [], comparisons: { verified: 0, disputed: 0 } });
  assert.equal(result.value, 100);
  assert.equal(result.limitedHistory, true);
  assert.deepEqual(result.factors.filter((f) => f.points === null).map((f) => f.key), ["repayment", "late", "missed", "consistency"]);
  const weaker = calculateScore({ ...base, installments: [], comparisons: { verified: 0, disputed: 0 }, outstanding: 600000 });
  assert.equal(weaker.value, 70); // 35 of the 50 points that could be measured
});

test("debt is scored from one to six months of income", () => {
  const debt = (outstanding) => points(calculateScore({ ...base, outstanding }), "debt");
  assert.deepEqual([0, 100000, 350000, 600000, 900000].map(debt), [15, 15, 7.5, 0, 0]);
  const noIncome = steady.filter((t) => t.type !== "sales");
  assert.equal(points(calculateScore({ ...base, transactions: noIncome, outstanding: 1 }), "debt"), 0);
});

test("cash flow gets full points at 20% left over, and none at a loss", () => {
  const spend = (amount) => points(calculateScore({ ...base, transactions: steady.map((t) => (t.type === "inventory" ? { ...t, amount } : t)) }), "cashFlow");
  assert.deepEqual([16000, 18000, 20000, 25000].map(spend), [15, 7.5, 0, 0]);
});

test("months without sales lower the consistency and activity points", () => {
  const gap = calculateScore({ ...base, transactions: steady.filter((t) => !t.date.startsWith("2026-07")) });
  assert.ok(points(gap, "revenue") < 7, `revenue ${points(gap, "revenue")}`);
  assert.equal(points(gap, "activity"), 8.3);
});

test("only the last 12 completed months count", () => {
  const old = Array.from({ length: 50 }, () => ({ date: "2024-01-01", type: "other_expense", amount: 900000 }));
  const result = calculateScore({ ...base, transactions: [...old, ...steady] });
  assert.equal(points(result, "cashFlow"), 15);
  assert.equal(calculateScore({ ...base, installments: [...good, item("2025-11-29", "missed")] }).value, 100);
});

test("disputed declarations lower consistency, and tips name the lender", () => {
  const result = calculateScore({ ...base, comparisons: { verified: 1, disputed: 1 }, installments: [...good, item("2026-10-20", "missed", "Bayan Lending")] });
  assert.equal(points(result, "consistency"), 2.5);
  assert.match(result.factors.find((f) => f.key === "missed").explanation, /Bayan Lending/);
  assert.ok(result.tips.length >= 2 && result.tips.length <= 3);
});

test("the reliability badge shows how many records are verified", () => {
  assert.deepEqual([[0, 0], [1, 10], [4, 10], [7, 10]].map(([v, t]) => reliabilityFor(v, t).label), ["Low", "Low", "Medium", "High"]);
});
