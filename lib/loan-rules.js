import { cleanIdNumber, isAmount, isChoice, isRealDate, text } from "./account-rules.js";
import { recordTypes } from "./options.js";

const AMOUNT_ERROR = "Enter an amount above zero, with up to two decimal places.";
const isPastDate = (value, today) => isRealDate(value) && value >= "2000-01-01" && value <= today;
const isReference = (value) => value === "" || /^[A-Z0-9][A-Z0-9/-]{0,39}$/.test(value);
const REFERENCE_ERROR = "Use up to 40 letters, numbers, hyphens or slashes for the reference number.";

// Same day each month. If that day doesn't exist, uses the month's last day.
export function buildSchedule(firstDue, count, amountDue) {
  const [year, month, day] = firstDue.split("-").map(Number);
  return Array.from({ length: count }, (_, i) => {
    const lastDay = new Date(Date.UTC(year, month + i, 0)).getUTCDate();
    const due = new Date(Date.UTC(year, month - 1 + i, Math.min(day, lastDay)));
    return { dueDate: due.toISOString().slice(0, 10), amountDue };
  });
}

export function readLoan(form, today) {
  const count = text(form, "installments");
  const values = {
    referenceNo: cleanIdNumber(text(form, "referenceNo")),
    principal: text(form, "principal"),
    purpose: text(form, "purpose"),
    dateReleased: text(form, "dateReleased"),
    firstDue: text(form, "firstDue"),
    installments: Number(count),
    installmentAmount: text(form, "installmentAmount"),
  };
  if (!isReference(values.referenceNo)) return { error: REFERENCE_ERROR };
  if (!isAmount(values.principal) || !isAmount(values.installmentAmount)) return { error: AMOUNT_ERROR };
  if (values.purpose.length > 255) return { error: "Use up to 255 characters for the purpose." };
  if (!isPastDate(values.dateReleased, today)) return { error: "Enter a release date from 2000 up to today." };
  const twoYearsLater = `${Number(values.dateReleased.slice(0, 4)) + 2}${values.dateReleased.slice(4)}`;
  if (!isRealDate(values.firstDue) || values.firstDue < values.dateReleased || values.firstDue > twoYearsLater) {
    return { error: "The first due date must be within two years after the release date." };
  }
  if (!/^\d{1,2}$/.test(count) || values.installments < 1 || values.installments > 60) return { error: "Enter 1 to 60 monthly installments." };
  // Allows up to 1 peso for rounding, such as three payments of 3,333.33.
  if (Number(values.installmentAmount) * values.installments + 1 < Number(values.principal)) {
    return { error: "The installments must add up to at least the amount borrowed." };
  }
  return { values };
}

export const paymentStatus = (dueDate, paidOn) => (paidOn <= dueDate ? "paid_on_time" : "paid_late");

// shortcut: each installment is paid in full or not at all, change this if lenders need partial payments
export function readPayment(form, today, { amountDue, dateReleased }) {
  const values = { paidOn: text(form, "paidOn"), amount: text(form, "amount") };
  if (!isPastDate(values.paidOn, today) || values.paidOn < dateReleased) {
    return { error: "Enter a payment date from the loan's release date up to today." };
  }
  if (!isAmount(values.amount) || Number(values.amount) < Number(amountDue)) return { error: "Enter the full installment amount or more." };
  return { values };
}

export function readInstallment(form, today, installment) {
  const outcome = text(form, "outcome");
  if (outcome === "missed") {
    if (installment.dueDate >= today) return { error: "This installment isn't overdue yet." };
    return { values: { status: "missed", paidOn: null, amount: null } };
  }
  if (outcome !== "paid") return { error: "Choose paid or missed." };
  const { values, error } = readPayment(form, today, installment);
  return error ? { error } : { values: { status: paymentStatus(installment.dueDate, values.paidOn), ...values } };
}

// Repayments use readInstallment, because they also need the installment's due date.
export function readCorrection(recordType, form, today) {
  if (recordType === "transaction") {
    const values = { type: text(form, "type"), amount: text(form, "amount"), date: text(form, "date") };
    if (!isChoice(recordTypes, values.type)) return { error: "Choose a type from the list." };
    if (!isAmount(values.amount)) return { error: AMOUNT_ERROR };
    if (!isPastDate(values.date, today)) return { error: "Enter a date from 2000 up to today." };
    return { values };
  }
  if (recordType === "loan") {
    const values = { principal: text(form, "principal"), dateReleased: text(form, "dateReleased") };
    if (!isAmount(values.principal)) return { error: AMOUNT_ERROR };
    if (!isPastDate(values.dateReleased, today)) return { error: "Enter a release date from 2000 up to today." };
    return { values };
  }
  return { error: "This record can't be corrected." };
}

export const cleanId = (value) => String(value ?? "").replace(/[^\w-]/g, "").slice(0, 36);

export function readLinks(form) {
  const values = {
    referenceNo: cleanIdNumber(text(form, "referenceNo")),
    institutionId: cleanId(text(form, "institutionId")),
    loanId: cleanId(text(form, "loanId")),
  };
  return isReference(values.referenceNo) ? { values } : { error: REFERENCE_ERROR };
}
