import test from "node:test";
import assert from "node:assert/strict";
import { buildProfile, changedFields, recordsToReview } from "./profile.js";

const today = "2026-11-30";
const months = ["2026-08", "2026-09", "2026-10"];
const record = (date, changes = {}) => ({
  id: date,
  date,
  type: "sales",
  kind: "income",
  category: "Sales",
  description: "Sales",
  amount: 10000,
  source: "self",
  sourceName: null,
  institutionId: null,
  verification: "Self-reported",
  ...changes,
});
const installment = (id, dueDate, status, changes = {}) => ({
  id,
  dueDate,
  amountDue: 1000,
  status,
  paidOn: null,
  amountPaid: null,
  claimedPaidOn: null,
  claimedAmount: null,
  verification: "Institution-reported",
  ...changes,
});
const loan = (changes = {}) => ({
  id: "loan",
  source: "institution",
  institutionId: "bank",
  lender: "Bank A",
  referenceNo: "R1",
  principal: 3000,
  dateReleased: "2026-08-01",
  verification: "Institution-reported",
  installments: [
    installment("a", "2026-09-15", "paid_on_time", { paidOn: "2026-09-15", amountPaid: 1000 }),
    installment("b", "2026-10-15", "missed"),
    installment("c", "2026-12-15", "pending"),
  ],
  ...changes,
});
const records = months.map((m) => record(`${m}-01`));
const build = (changes = {}) => buildProfile({ today, records, loans: [loan()], pairs: [], ...changes });

test("debt includes missed and future installments on every loan", () => {
  const own = loan({ id: "own", source: "self", institutionId: null, lender: "Family", installments: [installment("d", "2026-12-01", "pending")] });
  assert.equal(build().outstanding, 2000);
  assert.equal(build({ loans: [loan(), own] }).outstanding, 3000);
});

test("only loans reported by institutions affect repayment history", () => {
  const own = loan({ source: "self", lender: "Family" });
  assert.equal(build({ loans: [own] }).score.limitedHistory, true);
  assert.deepEqual(build({ loans: [own] }).lenders, []);
  assert.equal(build().score.limitedHistory, false);
  assert.deepEqual(build().lenders, [{ lender: "Bank A", onTime: 1, late: 0, missed: 1, upcoming: 1 }]);
});

test("the same lender's loans are grouped, but two institutions with one name stay separate", () => {
  assert.equal(build({ loans: [loan(), loan({ id: "two" })] }).lenders.length, 1);
  assert.equal(build({ loans: [loan(), loan({ id: "two", institutionId: "other" })] }).lenders.length, 2);
});

test("disputing a record doesn't change the score, but a correction does", () => {
  const claim = { claimedPaidOn: "2026-10-14", claimedAmount: 1000 };
  const score = (changes) => {
    const [a, b, c] = loan().installments;
    return build({ loans: [loan({ installments: [a, { ...b, ...changes }, c] })] }).score.value;
  };
  assert.equal(score({ verification: "Disputed" }), score({}));
  assert.ok(score({ status: "paid_on_time", paidOn: "2026-10-14", amountPaid: 1000, verification: "Verified" }) > score({}));
  // Disputing a payment that both sides agree on doesn't count as a mismatch.
  const agreed = { ...claim, status: "paid_on_time", paidOn: "2026-10-14", amountPaid: 1000 };
  assert.equal(score({ ...agreed, verification: "Disputed" }), score({ ...agreed, verification: "Verified" }));
});

test("matching records include linked copies, payment claims and corrections", () => {
  const points = (profile) => profile.score.factors.find((f) => f.key === "consistency").points;
  assert.equal(points(build()), null);
  assert.equal(points(build({ pairs: ["verified", "disputed"] })), 2.5);
  const claimed = (changes) => [loan({ installments: [installment("a", "2026-10-15", "missed", { claimedPaidOn: "2026-10-14", claimedAmount: 1000, ...changes })] })];
  assert.equal(points(build({ loans: claimed({ verification: "Disputed" }) })), 0);
  assert.equal(points(build({ loans: claimed({ status: "paid_late", paidOn: "2026-10-30", amountPaid: 1000, verification: "Verified" }) })), 5);
});

test("the reliability badge leaves out installments that haven't been reported", () => {
  assert.deepEqual(build({ records: [], loans: [loan({ verification: "Verified" })] }).reliability, { percent: 33, label: "Low", verified: 1, total: 3 });
});

test("sources are counted separately", () => {
  const reported = record("2026-10-02", { source: "institution", sourceName: "GCash", institutionId: "g" });
  assert.deepEqual(build({ records: [...records, reported] }).sources, [
    { name: "The business", count: 3 },
    { name: "GCash", count: 1 },
    { name: "Bank A", count: 3 },
  ]);
});

test("only records reported by institutions can be reviewed, and future installments can't", () => {
  const reported = record("2026-10-02", { source: "institution", sourceName: "GCash", institutionId: "g" });
  const items = recordsToReview([record("2026-10-01"), reported], [loan(), loan({ id: "own", source: "self" })]);
  assert.deepEqual(items.map((i) => [i.recordType, i.id]), [
    ["repayment", "b"],
    ["transaction", "2026-10-02"],
    ["repayment", "a"],
    ["loan", "loan"],
  ]);
});

test("only real changes are recorded", () => {
  const before = { amount: "5000.00", date: "2026-11-01", paidOn: null };
  assert.deepEqual(changedFields(before, { amount: "5000", date: "2026-11-01", paidOn: null }), []);
  assert.deepEqual(changedFields(before, { amount: "5000.01", date: "2026-11-02", paidOn: "2026-11-03" }), [
    { field: "amount", before: "5000.00", after: "5000.01" },
    { field: "date", before: "2026-11-01", after: "2026-11-02" },
    { field: "paidOn", before: null, after: "2026-11-03" },
  ]);
  // Empty isn't the same as zero.
  assert.equal(changedFields({ amountPaid: null }, { amountPaid: "0" }).length, 1);
});
