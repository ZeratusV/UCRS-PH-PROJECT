import test from "node:test";
import assert from "node:assert/strict";
import { cleanIdNumber, hashPassword, readRecord, readRegistration, verifyPassword } from "./account-rules.js";

const form = (values) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};
const login = { email: " Nena@Example.com ", password: " spaces kept ", agree: "on" };
const msme = {
  ...login,
  role: "msme",
  businessName: " Aling Nena Store ",
  ownerName: "Nena Ramos",
  idType: "dti",
  idNumber: " dti 123-456 ",
  industry: "retail",
  size: "micro",
  yearsOperating: "3",
};
const institution = {
  ...login,
  role: "institution",
  institutionName: "Bayan Lending",
  institutionType: "digital_lender",
  registrationNo: "cs2026 001",
};
const record = { type: "sales", note: "Morning sales", amount: "1250.50", date: "2026-11-30" };
const today = "2026-11-30";

const assertRejected = (read, base, changes) => {
  for (const change of changes) {
    const result = read(form({ ...base, ...change }));
    assert.ok(result.error && !result.values, JSON.stringify(change).slice(0, 60));
  }
};

test("an MSME registers with a DTI or business permit number, and its password isn't changed", () => {
  assert.deepEqual(readRegistration(form(msme)).values, {
    role: "msme",
    email: "nena@example.com",
    password: " spaces kept ",
    businessName: "Aling Nena Store",
    ownerName: "Nena Ramos",
    idType: "dti",
    idNumber: "DTI123-456",
    industry: "retail",
    size: "micro",
    yearsOperating: 3,
    disclosure: ["repayments"],
  });
  assert.equal(readRegistration(form({ ...msme, idType: "business_permit" })).values.idType, "business_permit");
});

test("an institution can register itself with its type", () => {
  assert.deepEqual(readRegistration(form(institution)).values, {
    role: "institution",
    email: "nena@example.com",
    password: " spaces kept ",
    institutionName: "Bayan Lending",
    institutionType: "digital_lender",
    registrationNo: "CS2026001",
  });
});

test("nobody can register as an admin or regulator", () => {
  assertRejected(readRegistration, msme, [{ role: "admin" }, { role: "regulator" }, { role: "" }, { role: "toString" }]);
});

test("MSME registration rejects missing, badly formed or overlong details", () => {
  assertRejected(readRegistration, msme, [
    { businessName: "   " },
    { businessName: "x".repeat(121) },
    { ownerName: "" },
    { idType: "passport" },
    { idType: "constructor" },
    { idNumber: "12" },
    { idNumber: "<script>" },
    { idNumber: "1".repeat(41) },
    { industry: "unknown" },
    { size: "huge" },
    { yearsOperating: "" },
    { yearsOperating: "-1" },
    { yearsOperating: "1.5" },
    { yearsOperating: "201" },
    { email: "not-an-email" },
    { email: `${"a".repeat(250)}@example.com` },
    { email: new Blob(["x"]) },
    { password: "short" },
    { password: "x".repeat(129) },
    { agree: "" },
  ]);
});

test("institution registration rejects missing or badly formed details", () => {
  assertRejected(readRegistration, institution, [{ institutionName: "" }, { institutionType: "casino" }, { registrationNo: "" }]);
});

test("ID numbers match even if capitals or spaces are different", () => {
  assert.equal(cleanIdNumber(" dti 123-456 "), cleanIdNumber("DTI123-456"));
});

test("a record keeps its exact amount, and its note is optional", () => {
  assert.deepEqual(readRecord(form({ ...record, note: "Morning\u0000 sales " }), today).values, record);
  assert.equal(readRecord(form({ ...record, note: "" }), today).values.note, "");
});

test("records reject invalid types, notes, amounts and dates", () => {
  assertRejected((data) => readRecord(data, today), record, [
    { type: "" },
    { type: "toString" },
    { type: "loan_proceeds" },
    { note: "x".repeat(256) },
    { amount: "0.00" },
    { amount: "-5" },
    { amount: "1.005" },
    { amount: "1e9" },
    { amount: "10000000000" },
    { date: "2026-12-01" },
    { date: "2026-02-30" },
    { date: "1999-12-31" },
    { date: "yesterday" },
  ]);
});

test("passwords are salted, and only the right one matches", async () => {
  const first = await hashPassword("correct horse 1");
  const second = await hashPassword("correct horse 1");
  assert.notEqual(first, second);
  assert.ok(!first.includes("correct horse"));
  assert.equal(await verifyPassword("correct horse 1", first), true);
  assert.equal(await verifyPassword("correct horse 2", first), false);
});

test("checking a password for an unknown account still does the work and fails", async () => {
  const start = performance.now();
  assert.equal(await verifyPassword("anything at all", undefined), false);
  assert.ok(performance.now() - start > 20, "this was too fast, so it would reveal which emails have accounts");
});

test("an MSME's sharing choices are saved with debt repayment always included, and institutions have none", () => {
  const chosen = readRegistration(form({ ...msme, share_income: "on", share_loans: "on" })).values;
  assert.deepEqual(chosen.disclosure, ["income", "loans", "repayments"]);
  assert.equal("disclosure" in readRegistration(form(institution)).values, false);
});
