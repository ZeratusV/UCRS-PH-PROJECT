import test from "node:test";
import assert from "node:assert/strict";
import { compareLoans, comparePayment, pairTransactions } from "./matching.js";

const record = (id, changes = {}) => ({ id, type: "sales", date: "2026-11-10", amount: "1000.00", referenceNo: "", ...changes });
const pairs = (own, theirs) => pairTransactions(own, theirs).map((p) => [p.own.id, p.theirs.id, p.result]);

test("records match if the type is the same, dates are within 3 days and amounts are within 5%", () => {
  assert.deepEqual(pairs([record("a", { date: "2026-11-13", amount: "1050.00" })], [record("x")]), [["a", "x", "match"]]);
  for (const change of [{ date: "2026-11-14" }, { amount: "1050.01" }, { amount: "949.99" }, { type: "rent" }]) {
    assert.deepEqual(pairs([record("a", change)], [record("x")]), [], JSON.stringify(change));
  }
});

test("dates are compared correctly across months", () => {
  assert.deepEqual(pairs([record("a", { date: "2026-12-01" })], [record("x", { date: "2026-11-29" })]), [["a", "x", "match"]]);
});

test("the same reference number with different details is a conflict", () => {
  const ref = { referenceNo: "R1" };
  assert.deepEqual(pairs([record("a", ref)], [record("x", ref)]), [["a", "x", "match"]]);
  assert.deepEqual(pairs([record("a", { ...ref, amount: "500" })], [record("x", ref)]), [["a", "x", "conflict"]]);
  assert.deepEqual(pairs([record("a", { ...ref, type: "rent" })], [record("x", ref)]), [["a", "x", "conflict"]]);
});

test("different reference numbers never match", () => {
  assert.deepEqual(pairs([record("a", { referenceNo: "R1" })], [record("x", { referenceNo: "R2" })]), []);
});

test("each record is used once, with reference numbers and the closest records matched first", () => {
  const own = [record("a"), record("b", { date: "2026-11-12" }), record("c", { referenceNo: "R9", amount: "1" })];
  const theirs = [record("x", { date: "2026-11-12" }), record("y", { referenceNo: "R9" }), record("z", { date: "2026-11-11" })];
  assert.deepEqual(pairs(own, theirs).sort(), [["a", "z", "match"], ["b", "x", "match"], ["c", "y", "conflict"]]);
  assert.equal(pairs([record("a"), record("b")], [record("x")]).length, 1);
});

test("loans conflict if the amount or release date is too different", () => {
  const loan = { principal: "30000.00", dateReleased: "2026-08-20" };
  assert.equal(compareLoans({ ...loan, principal: "28500.00", dateReleased: "2026-08-23" }, loan), "match");
  assert.equal(compareLoans({ ...loan, principal: "28499.99" }, loan), "conflict");
  assert.equal(compareLoans({ ...loan, dateReleased: "2026-08-24" }, loan), "conflict");
});

test("payment claims are compared only after the lender reports a result", () => {
  const claim = { claimedPaidOn: "2026-11-14", claimedAmount: "5000.00" };
  const paid = { status: "paid_on_time", paidOn: "2026-11-15", amountPaid: "5000.00" };
  assert.equal(comparePayment({ ...claim, status: "missed", paidOn: null, amountPaid: null }), "conflict");
  assert.equal(comparePayment({ ...claim, ...paid }), "match");
  assert.equal(comparePayment({ ...claim, ...paid, paidOn: "2026-11-18" }), "conflict");
  assert.equal(comparePayment({ ...claim, ...paid, amountPaid: "6000.00" }), "conflict");
  assert.equal(comparePayment({ ...claim, status: "pending", paidOn: null, amountPaid: null }), null);
  assert.equal(comparePayment({ claimedPaidOn: null, claimedAmount: null, ...paid }), null);
});
