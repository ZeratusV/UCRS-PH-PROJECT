import test from "node:test";
import assert from "node:assert/strict";
import { buildSchedule, paymentStatus, readCorrection, readInstallment, readLinks, readLoan, readPayment } from "./loan-rules.js";

const form = (values) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};
const today = "2026-11-30";
const loan = {
  referenceNo: " jh 001 ",
  principal: "30000",
  purpose: "Holiday stock",
  dateReleased: "2026-08-20",
  firstDue: "2026-09-15",
  installments: "6",
  installmentAmount: "5250.50",
};
const rejects = (read, base, changes) => {
  for (const change of changes) {
    const result = read(form({ ...base, ...change }));
    assert.ok(result.error && !result.values, JSON.stringify(change));
  }
};

test("monthly installments keep the same day, or use the month's last day", () => {
  assert.deepEqual(
    buildSchedule("2027-01-31", 3, "100.50"),
    [
      { dueDate: "2027-01-31", amountDue: "100.50" },
      { dueDate: "2027-02-28", amountDue: "100.50" },
      { dueDate: "2027-03-31", amountDue: "100.50" },
    ],
  );
  assert.equal(buildSchedule("2026-11-15", 3, "1")[2].dueDate, "2027-01-15");
});

test("a loan's details are cleaned up and its amounts stay exact", () => {
  assert.deepEqual(readLoan(form(loan), today).values, {
    referenceNo: "JH001",
    principal: "30000",
    purpose: "Holiday stock",
    dateReleased: "2026-08-20",
    firstDue: "2026-09-15",
    installments: 6,
    installmentAmount: "5250.50",
  });
  assert.ok(readLoan(form({ ...loan, principal: "10000", installments: "3", installmentAmount: "3333.33" }), today).values, "centavo rounding was refused");
});

test("loans reject impossible details", () => {
  rejects((f) => readLoan(f, today), loan, [
    { referenceNo: "<script>" },
    { referenceNo: "1".repeat(41) },
    { principal: "0" },
    { principal: "1e5" },
    { purpose: "x".repeat(256) },
    { dateReleased: "2026-12-01" },
    { dateReleased: "2026-02-30" },
    { firstDue: "2026-08-19" },
    { firstDue: "2036-08-20" },
    { installments: "0" },
    { installments: "61" },
    { installments: "1.5" },
    { installmentAmount: "-1" },
    { installmentAmount: "100" },
  ]);
});

test("a reference number is optional here, so each form can decide if it needs one", () => {
  assert.equal(readLoan(form({ ...loan, referenceNo: "" }), today).values.referenceNo, "");
});

test("payments need a real past date and the full installment", () => {
  const rule = (f) => readPayment(f, today, { amountDue: "5000.00", dateReleased: "2026-08-20" });
  assert.deepEqual(rule(form({ paidOn: "2026-11-14", amount: "5000" })).values, { paidOn: "2026-11-14", amount: "5000" });
  rejects(rule, { paidOn: "2026-11-14", amount: "5000" }, [{ paidOn: "2026-12-01" }, { paidOn: "2026-08-19" }, { paidOn: "" }, { amount: "4999.99" }, { amount: "abc" }]);
});

test("paying on the due date is on time, and the next day is late", () => {
  assert.equal(paymentStatus("2026-11-15", "2026-11-15"), "paid_on_time");
  assert.equal(paymentStatus("2026-11-15", "2026-11-16"), "paid_late");
});

test("an installment can be missed only after its due date", () => {
  const item = { dueDate: "2026-11-15", amountDue: "5000.00", dateReleased: "2026-08-20" };
  assert.deepEqual(readInstallment(form({ outcome: "missed" }), today, item).values, { status: "missed", paidOn: null, amount: null });
  assert.deepEqual(readInstallment(form({ outcome: "paid", paidOn: "2026-11-20", amount: "5000" }), today, item).values, {
    status: "paid_late",
    paidOn: "2026-11-20",
    amount: "5000",
  });
  assert.ok(readInstallment(form({ outcome: "missed" }), today, { ...item, dueDate: today }).error);
  assert.ok(readInstallment(form({ outcome: "pending" }), today, item).error);
});

test("corrections use the right fields for each kind of record", () => {
  assert.deepEqual(readCorrection("transaction", form({ type: "rent", amount: "10", date: "2026-11-01" }), today).values, {
    type: "rent",
    amount: "10",
    date: "2026-11-01",
  });
  assert.deepEqual(readCorrection("loan", form({ principal: "100", dateReleased: "2026-01-01" }), today).values, {
    principal: "100",
    dateReleased: "2026-01-01",
  });
  assert.ok(readCorrection("transaction", form({ type: "bribe", amount: "10", date: "2026-11-01" }), today).error);
  assert.ok(readCorrection("loan", form({ principal: "0", dateReleased: "2026-01-01" }), today).error);
  assert.ok(readCorrection("users", form({}), today).error);
});

test("optional links remove unsafe characters", () => {
  assert.deepEqual(readLinks(form({ referenceNo: " ab-1 ", institutionId: "x\u0000y'", loanId: "" })).values, {
    referenceNo: "AB-1",
    institutionId: "xy",
    loanId: "",
  });
  assert.ok(readLinks(form({ referenceNo: "<b>" })).error);
});
