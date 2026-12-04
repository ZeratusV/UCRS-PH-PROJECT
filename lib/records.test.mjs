import test from "node:test";
import assert from "node:assert/strict";
import { canDispute, chartStep, consentStatus, monthlyCashFlow, openDispute, outstandingDebt, resolveDispute, reviewSubmission } from "./records.js";

const missed = {
  id: "r1", msmeId: "m1", institutionId: "lender", date: "2026-11-15", kind: "repayment", amount: 5000,
  payment: "Missed", verification: "Institution-reported",
  scoreAfterCorrection: { value: 82, grade: "A", label: "Strong" },
};
const start = () => ({
  msmes: [
    { id: "m1", score: { value: 76, grade: "B", label: "Good" } },
    { id: "m2", score: { value: 60, grade: "C", label: "Fair" } },
  ],
  records: [missed, { ...missed, id: "r2", msmeId: "m2" }],
});

test("opening a dispute marks only that record and keeps the score", () => {
  const before = start();
  const after = openDispute(before, "r1", "  I paid on Nov 14  ");
  assert.equal(after.records[0].verification, "Disputed");
  assert.deepEqual(after.records[0].dispute, { reason: "I paid on Nov 14", status: "open" });
  assert.equal(after.records[0].payment, "Missed");
  assert.deepEqual(after.records[1], before.records[1]);
  assert.deepEqual(after.msmes, before.msmes);
  assert.equal(before.records[0].verification, "Institution-reported");
});

test("a dispute needs a reason and a disputable record", () => {
  const s = start();
  assert.equal(openDispute(s, "r1", "   "), s);
  const opened = openDispute(s, "r1", "Paid");
  assert.equal(openDispute(opened, "r1", "Again"), opened);
  assert.equal(canDispute(missed), true);
  assert.equal(canDispute({ ...missed, payment: "Paid" }), false);
});

test("correcting marks the record paid and verified and updates only that MSME's score", () => {
  const after = resolveDispute(openDispute(start(), "r1", "Paid"), "r1", "corrected", "Receipt matched");
  assert.equal(after.records[0].payment, "Paid");
  assert.equal(after.records[0].verification, "Verified");
  assert.equal(after.records[0].dispute.status, "corrected");
  assert.equal(after.records[0].dispute.note, "Receipt matched");
  assert.deepEqual(after.msmes[0].score, missed.scoreAfterCorrection);
  assert.equal(after.msmes[0].previousScore, 76);
  assert.equal(after.msmes[1].score.value, 60);
});

test("keeping a record needs a note, and leaves it disputed with the same score", () => {
  const opened = openDispute(start(), "r1", "Paid");
  assert.equal(resolveDispute(opened, "r1", "kept", " "), opened);
  const after = resolveDispute(opened, "r1", "kept", "No payment found");
  assert.equal(after.records[0].payment, "Missed");
  assert.equal(after.records[0].verification, "Disputed");
  assert.deepEqual(after.records[0].dispute, { reason: "Paid", status: "kept", note: "No payment found" });
  assert.equal(after.msmes[0].score.value, 76);
});

test("only an open dispute can be resolved", () => {
  const s = start();
  assert.equal(resolveDispute(s, "r1", "corrected", ""), s);
  const done = resolveDispute(openDispute(s, "r1", "Paid"), "r1", "kept", "No payment found");
  assert.equal(resolveDispute(done, "r1", "corrected", ""), done);
});

test("cash flow counts income and expenses by month, not loans or repayments", () => {
  const rows = monthlyCashFlow([
    { date: "2026-11-03", kind: "income", amount: 100 },
    { date: "2026-10-03", kind: "income", amount: 70 },
    { date: "2026-11-04", kind: "expense", amount: 30 },
    { date: "2026-11-05", kind: "loan", amount: 900 },
    { date: "2026-11-06", kind: "repayment", amount: 50, payment: "Paid" },
  ]);
  assert.deepEqual(rows, [
    { month: "2026-10", income: 70, expenses: 0, net: 70 },
    { month: "2026-11", income: 100, expenses: 30, net: 70 },
  ]);
});

test("outstanding debt is every unpaid installment, and counts its lenders", () => {
  assert.deepEqual(outstandingDebt([
    missed,
    { ...missed, id: "a", payment: "Upcoming", amount: 2000 },
    { ...missed, id: "b", payment: "Paid" },
    { ...missed, id: "c", payment: "Upcoming", institutionId: "bank", amount: 1000 },
    { kind: "loan", institutionId: "other", amount: 9999 },
  ]), { total: 8000, institutions: 2 });
});

test("consent is active, expiring within 60 days, or expired", () => {
  assert.equal(consentStatus("2027-02-01", "2026-11-30"), "Active");
  assert.equal(consentStatus("2027-01-29", "2026-11-30"), "Expiring soon");
  assert.equal(consentStatus("2026-11-30", "2026-11-30"), "Expired");
});

test("cash flow shows months without records as zero", () => {
  const rows = monthlyCashFlow([
    { date: "2026-02-10", kind: "income", amount: 50 },
    { date: "2025-12-05", kind: "expense", amount: 20 },
  ]);
  assert.deepEqual(rows.map((r) => [r.month, r.net]), [["2025-12", -20], ["2026-01", 0], ["2026-02", 50]]);
});

test("the chart scale fits the largest amount in four round steps", () => {
  assert.equal(chartStep(185000), 50000);
  assert.equal(chartStep(200001), 100000);
  assert.equal(chartStep(950), 250);
  assert.equal(chartStep(0), 1);
});

const cashStart = () => ({
  submissions: [{ id: "s1", msmeId: "m1", verifier: "bank", status: "Being verified", reason: "" }],
  records: [
    { id: "c1", msmeId: "m1", date: "2026-10-07", kind: "income", amount: 10850, description: "Cash sales", verification: "Being verified", submissionId: "s1" },
    { id: "c2", msmeId: "m1", date: "2026-10-12", kind: "expense", amount: 2800, description: "Gas tank", verification: "Being verified", submissionId: "s1" },
    { id: "o1", msmeId: "m1", date: "2026-10-12", kind: "expense", amount: 900, description: "Other", verification: "Self-reported" },
  ],
});

test("verifying a submission verifies its records and no others", () => {
  const before = cashStart();
  const after = reviewSubmission(before, "s1", "verified", "", "2026-12-01");
  assert.equal(after.submissions[0].status, "Verified");
  assert.deepEqual(after.records.map((r) => r.verification), ["Verified", "Verified", "Self-reported"]);
  assert.equal(before.records[0].verification, "Being verified");
});

test("an unverified submission keeps what the MSME reported and shows the reason", () => {
  const before = cashStart();
  const after = reviewSubmission(before, "s1", "unable", "  The sales book has no dates.  ", "2026-12-01");
  assert.equal(after.submissions[0].status, "Unable to verify");
  assert.equal(after.submissions[0].reason, "The sales book has no dates.");
  for (const [i, record] of after.records.slice(0, 2).entries()) {
    assert.equal(record.verification, "Unable to verify");
    assert.equal(record.review.reason, "The sales book has no dates.");
    const { verification, review, ...reported } = record;
    const { verification: old, ...original } = before.records[i];
    assert.deepEqual(reported, original);
  }
  assert.equal(after.records.length, before.records.length);
});

test("a submission can't be left unverified without a reason, and is only reviewed once", () => {
  const s = cashStart();
  assert.equal(reviewSubmission(s, "s1", "unable", "   ", "2026-12-01"), s);
  assert.equal(reviewSubmission(s, "missing", "verified", "", "2026-12-01"), s);
  const done = reviewSubmission(s, "s1", "verified", "", "2026-12-01");
  assert.equal(reviewSubmission(done, "s1", "unable", "Changed my mind", "2026-12-02"), done);
});
