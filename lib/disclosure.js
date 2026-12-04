import { recordTypes } from "./options.js";

// The kinds of information an MSME agrees to share with institutions. Debt repayment is always shared.
export const DISCLOSURE = {
  income: "Income",
  expenses: "Expenses",
  loans: "Loan receipts",
  repayments: "Debt repayment",
};
export const REQUIRED = "repayments";
export const ALL = Object.keys(DISCLOSURE);

// Forms can be sent without the page, so debt repayment is added here, whatever was sent.
export const readDisclosure = (form) => ALL.filter((key) => key === REQUIRED || form.get(`share_${key}`) === "on");

export const sharedNames = (shared) => ALL.filter((key) => shared.includes(key)).map((key) => DISCLOSURE[key]);

// Record types an institution may see. Income types need "income", and expense types need "expenses".
export const typesFor = (shared) =>
  Object.keys(recordTypes).filter((type) => shared.includes(recordTypes[type].kind === "income" ? "income" : "expenses"));

// Without "loan receipts", the loan keeps its lender, reference and installments, but not what was borrowed,
// what it was for or when it was released.
export function limitToShared({ records, loans }, shared) {
  return {
    records: records.filter((record) => shared.includes(record.kind === "income" ? "income" : "expenses")),
    loans: shared.includes("loans") ? loans : loans.map((loan) => ({ ...loan, principal: null, purpose: "", dateReleased: null })),
  };
}
