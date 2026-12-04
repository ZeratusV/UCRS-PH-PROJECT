import test from "node:test";
import assert from "node:assert/strict";
import { limitToShared, readDisclosure, sharedNames, typesFor } from "./disclosure.js";

const form = (entries) => new Map(Object.entries(entries));

test("debt repayment is always shared, even if the form leaves it out", () => {
  assert.deepEqual(readDisclosure(form({})), ["repayments"]);
  assert.deepEqual(readDisclosure(form({ share_repayments: "off" })), ["repayments"]);
});

test("the optional choices are shared only when they are ticked, and other values are ignored", () => {
  assert.deepEqual(readDisclosure(form({ share_income: "on", share_loans: "on", share_salaries: "on", share_expenses: "yes" })), [
    "income",
    "loans",
    "repayments",
  ]);
});

test("names come back in the same order as the form", () => {
  assert.deepEqual(sharedNames(["repayments", "income"]), ["Income", "Debt repayment"]);
});

test("income and expense types follow their own choice", () => {
  assert.deepEqual(typesFor(["repayments"]), []);
  assert.deepEqual(typesFor(["income"]), ["sales", "other_income"]);
  assert.deepEqual(typesFor(["expenses"]), ["inventory", "rent", "utilities", "salaries", "other_expense"]);
});

const records = [
  { id: "a", kind: "income", amount: 100 },
  { id: "b", kind: "expense", amount: 40 },
];
const loans = [{ id: "l", lender: "JuanHand", referenceNo: "R-1", principal: 5000, purpose: "Stock", dateReleased: "2026-01-05", installments: [{ id: "i" }] }];

test("only the shared kinds of records pass", () => {
  assert.deepEqual(limitToShared({ records, loans }, ["income", "repayments"]).records.map((r) => r.id), ["a"]);
  assert.deepEqual(limitToShared({ records, loans }, ["expenses", "repayments"]).records.map((r) => r.id), ["b"]);
  assert.deepEqual(limitToShared({ records, loans }, ["repayments"]).records, []);
});

test("without loan receipts, the amount, purpose and date are hidden but the installments stay", () => {
  const [loan] = limitToShared({ records, loans }, ["repayments"]).loans;
  assert.deepEqual([loan.principal, loan.purpose, loan.dateReleased], [null, "", null]);
  assert.deepEqual([loan.lender, loan.referenceNo, loan.installments.length], ["JuanHand", "R-1", 1]);
  assert.equal(limitToShared({ records, loans }, ["loans", "repayments"]).loans[0].principal, 5000);
});

test("a profile built from debt repayment only holds no income, expenses or loan amounts", async () => {
  const { buildProfile } = await import("./profile.js");
  const inst = (id, dueDate, status) => ({ id, dueDate, status, amountDue: 1000, amountPaid: 1000, verification: "Institution-reported" });
  const loan = {
    id: "l1", source: "institution", institutionId: "i1", lender: "JuanHand", referenceNo: "R-1", principal: 5000, purpose: "Stock",
    dateReleased: "2026-01-05", verification: "Institution-reported", lenderType: "digital_lender",
    installments: [inst("a", "2026-08-05", "paid_on_time"), inst("b", "2026-09-05", "missed"), inst("c", "2026-12-05", "pending")],
  };
  const all = { records: [{ id: "t", kind: "income", type: "sales", date: "2026-10-01", amount: 9000, source: "self", verification: "Self-reported" }], loans: [loan] };
  const shared = ["repayments"];
  const profile = buildProfile({
    today: "2026-11-30", ...limitToShared(all, shared), pairs: [], hidden: { income: true, expenses: true },
  });
  assert.deepEqual(profile.records, []);
  assert.equal(profile.loans[0].principal, null);
  assert.equal(profile.score.value, null);
  // Repayment details still come through.
  assert.equal(profile.outstanding, 2000);
  assert.deepEqual(profile.lenders, [{ lender: "JuanHand", onTime: 1, late: 0, missed: 1, upcoming: 1 }]);
  assert.ok(!JSON.stringify(profile).includes("9000") && !JSON.stringify(profile).includes("Stock"));
});
