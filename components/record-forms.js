"use client";

import { useActionState } from "react";
import { confirmRecord, disputeRecord, recordPayment, resolveDispute, updateInstallment } from "@/app/record-actions";
import { paymentLabels } from "@/lib/options";
import { Choice, Field, FormError, recordOptions, Saved, SubmitButton } from "./account-forms";

// children is a function that receives what was typed, so people don't start over after an error.
function ActionForm({ action, hidden, submit, saved = "Saved.", buttonClass, children }) {
  const [state, run, pending] = useActionState(action, {});
  return (
    <form action={run} className="grid items-end gap-5 sm:grid-cols-2">
      {Object.entries(hidden ?? {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {children(state.fields ?? {})}
      <div className="space-y-3 sm:col-span-2">
        <FormError>{state.error}</FormError>
        <Saved show={state.saved && !pending}>{saved}</Saved>
        <SubmitButton pending={pending} className={buttonClass}>
          {submit}
        </SubmitButton>
      </div>
    </form>
  );
}

// A one-button form that can show an error. If there's a confirm message, it asks first.
export function RecordAction({ action, hidden, label, about, confirm, className = "btn-secondary" }) {
  const [state, run, pending] = useActionState(action, {});
  return (
    <form
      action={run}
      onSubmit={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
    >
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button type="submit" disabled={pending} aria-label={`${label}: ${about}`} className={`${className} disabled:opacity-60`}>
        {label}
      </button>
      {state.error && <FormError>{state.error}</FormError>}
    </form>
  );
}

// The label says which record it's for, because a page can have many of these.
function Fold({ label, about, children }) {
  return (
    <details className="w-full">
      <summary aria-label={`${label}: ${about}`} className="text-link cursor-pointer py-2.5">
        {label}
      </summary>
      <div className="mt-2 rounded-md bg-canvas p-4">{children}</div>
    </details>
  );
}

const Money = (props) => <Field type="number" inputMode="decimal" min="0.01" max="9999999999.99" step="0.01" {...props} />;
const PastDate = ({ today, ...props }) => <Field type="date" min="2000-01-01" max={today} {...props} />;

function TextBox({ label, hint, ...props }) {
  return (
    <label className="block font-semibold sm:col-span-2">
      {label}
      {hint && <span className="block text-sm font-normal text-muted">{hint}</span>}
      <textarea rows={3} maxLength={500} className="field font-normal" {...props} />
    </label>
  );
}

const TypeChoice = ({ value }) => (
  <Choice label="Type" hint="Where the money came from or went." name="type" value={value}>
    <optgroup label="Income">{recordOptions("income")}</optgroup>
    <optgroup label="Expenses">{recordOptions("expense")}</optgroup>
  </Choice>
);

// businessId is set when an institution adds the record. Otherwise, the MSME is adding its own.
export function RecordForm({ action, today, businessId, institutions = [], loans = [] }) {
  return (
    <ActionForm action={action} hidden={businessId && { businessId }} submit="Save record" saved="Record saved.">
      {(fields) => (
        <>
          <TypeChoice value={fields.type} />
          <Money label="Amount (₱)" hint="The amount received or paid." name="amount" defaultValue={fields.amount} />
          <PastDate
            today={today}
            label="Date"
            hint="The day the money was received or paid."
            name="date"
            defaultValue={fields.date ?? today}
          />
          <Field
            label="Reason or note (optional)"
            hint="For example, morning sales."
            name="note"
            required={false}
            maxLength={255}
            defaultValue={fields.note}
          />
          {institutions.length > 0 && (
            <Choice
              label="Institution (optional)"
              hint="If the money went through one, choose it so both sides' records can be matched."
              name="institutionId"
              value={fields.institutionId}
              none="None"
            >
              {institutions.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </Choice>
          )}
          {(businessId || institutions.length > 0) && (
            <Field
              label="Reference number (optional)"
              hint="Use the number on the receipt or statement."
              name="referenceNo"
              required={false}
              maxLength={60}
              autoComplete="off"
              defaultValue={fields.referenceNo}
            />
          )}
          {loans.length > 0 && (
            <Choice
              label="Related loan (optional)"
              hint="Choose one if this money came from a loan or was spent using it."
              name="loanId"
              value={fields.loanId}
              none="None"
            >
              {loans.map((loan) => (
                <option key={loan.id} value={loan.id}>
                  {[loan.lender, loan.referenceNo].filter(Boolean).join(", ")}
                </option>
              ))}
            </Choice>
          )}
        </>
      )}
    </ActionForm>
  );
}

export function LoanForm({ action, today, businessId, institutions = [] }) {
  return (
    <ActionForm action={action} hidden={businessId && { businessId }} submit="Save loan" saved="Loan saved.">
      {(fields) => (
        <>
          {!businessId && (
            <>
              {institutions.length > 0 && (
                <Choice
                  label="Connected institution"
                  hint="Choose your lender if it's listed. Its record will be matched with yours."
                  name="institutionId"
                  value={fields.institutionId}
                  none="My lender isn't listed"
                >
                  {institutions.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </Choice>
              )}
              <Field
                label={institutions.length > 0 ? "Other lender" : "Lender"}
                hint={
                  institutions.length > 0
                    ? "If your lender isn't listed above, enter its name. For a loan from a person, enter Family or Friend."
                    : "For a loan from a person, enter Family or Friend instead of their name."
                }
                name="lenderName"
                required={institutions.length === 0}
                maxLength={120}
                defaultValue={fields.lenderName}
              />
            </>
          )}
          <Field
            label={businessId ? "Reference number" : "Reference number (optional)"}
            hint={
              businessId
                ? "The business needs the same number for both records to match."
                : "Required if you choose a connected institution. Use the number on your loan papers."
            }
            name="referenceNo"
            required={Boolean(businessId)}
            maxLength={60}
            autoComplete="off"
            defaultValue={fields.referenceNo}
          />
          <Money label="Amount borrowed (₱)" hint="Don't include interest or fees." name="principal" defaultValue={fields.principal} />
          <Field
            label="Purpose (optional)"
            hint="For example, to buy stock."
            name="purpose"
            required={false}
            maxLength={255}
            defaultValue={fields.purpose}
          />
          <PastDate
            today={today}
            label="Release date"
            hint="The day the business received the money."
            name="dateReleased"
            defaultValue={fields.dateReleased}
          />
          <Field
            label="First due date"
            hint="Later installments are due on the same day each month."
            name="firstDue"
            type="date"
            min="2000-01-01"
            defaultValue={fields.firstDue}
          />
          <Field
            label="Number of monthly installments"
            hint="From 1 to 60."
            name="installments"
            type="number"
            inputMode="numeric"
            min="1"
            max="60"
            step="1"
            defaultValue={fields.installments}
          />
          <Money
            label="Amount due each month (₱)"
            hint="Include any interest and fees."
            name="installmentAmount"
            defaultValue={fields.installmentAmount}
          />
        </>
      )}
    </ActionForm>
  );
}

export function PaymentForm({ item, today, about, isClaim }) {
  return (
    <Fold label={item.paidOn || item.claimedPaidOn ? "Edit payment" : "Record payment"} about={about}>
      <ActionForm action={recordPayment} hidden={{ id: item.id }} submit="Save payment" saved="Payment saved.">
        {(fields) => (
          <>
            {isClaim && (
              <p className="text-sm text-muted sm:col-span-2">
                This will be compared with the lender&apos;s record. If they don&apos;t match, the lender will see your payment date and
                amount in a dispute.
              </p>
            )}
            <PastDate today={today} label="Payment date" name="paidOn" defaultValue={fields.paidOn ?? item.paidOn ?? item.claimedPaidOn} />
            <Money
              label="Amount paid (₱)"
              name="amount"
              defaultValue={fields.amount ?? item.amountPaid ?? item.claimedAmount ?? item.amountDue}
            />
          </>
        )}
      </ActionForm>
    </Fold>
  );
}

const InstallmentFields = ({ fields, item, today }) => (
  <>
    <Choice label="Result" name="outcome" value={fields.outcome}>
      <option value="paid">Paid in full</option>
      <option value="missed">Missed</option>
    </Choice>
    <div className="hidden sm:block" />
    <PastDate
      today={today}
      label="Payment date"
      hint="Leave blank if missed."
      name="paidOn"
      required={false}
      defaultValue={fields.paidOn ?? item.paidOn ?? ""}
    />
    <Money
      label="Amount paid (₱)"
      hint="Not used if missed."
      name="amount"
      required={false}
      defaultValue={fields.amount ?? item.amountPaid ?? item.amountDue}
    />
  </>
);

export function InstallmentForm({ item, today, about }) {
  return (
    <Fold label="Update" about={about}>
      <ActionForm action={updateInstallment} hidden={{ id: item.id }} submit="Save installment" saved="Installment saved.">
        {(fields) => <InstallmentFields fields={fields} item={item} today={today} />}
      </ActionForm>
    </Fold>
  );
}

export function ReviewForms({ recordType, id, verification, canDispute, about }) {
  const hidden = { recordType, id };
  return (
    <div className="mt-2 flex flex-wrap items-start gap-x-5 gap-y-2">
      {verification === "Institution-reported" && (
        <RecordAction action={confirmRecord} hidden={hidden} label="Confirm" about={about} className="btn-primary" />
      )}
      {canDispute && (
        <Fold label="Dispute" about={about}>
          <ActionForm action={disputeRecord} hidden={hidden} submit="Send dispute">
            {(fields) => (
              <TextBox
                label="What's wrong?"
                hint="The institution will see this. Don't include account numbers, PINs or passwords."
                name="reason"
                required
                defaultValue={fields.reason}
              />
            )}
          </ActionForm>
        </Fold>
      )}
    </div>
  );
}

function CorrectionFields({ dispute, fields, today }) {
  if (dispute.recordType === "transaction") {
    return (
      <>
        <TypeChoice value={fields.type ?? dispute.type} />
        <Money label="Amount (₱)" name="amount" defaultValue={fields.amount ?? dispute.amount} />
        <PastDate today={today} label="Date" name="date" defaultValue={fields.date ?? dispute.date} />
      </>
    );
  }
  if (dispute.recordType === "loan") {
    return (
      <>
        <Money label="Amount borrowed (₱)" name="principal" defaultValue={fields.principal ?? dispute.principal} />
        <PastDate
          today={today}
          label="Release date"
          name="dateReleased"
          defaultValue={fields.dateReleased ?? dispute.dateReleased}
        />
      </>
    );
  }
  return (
    <>
      <p className="text-sm text-muted sm:col-span-2">Current result: {paymentLabels[dispute.paymentStatus]}</p>
      <InstallmentFields fields={fields} item={dispute} today={today} />
    </>
  );
}

export function ResolveForms({ dispute, today, about }) {
  return (
    <div className="mt-3 flex flex-col">
      <Fold label="Correct the record" about={about}>
        <ActionForm action={resolveDispute} hidden={{ id: dispute.id, decision: "corrected" }} submit="Save correction">
          {(fields) => (
            <>
              <CorrectionFields dispute={dispute} fields={fields} today={today} />
              <TextBox label="Note (optional)" hint="The business will see this." name="note" defaultValue={fields.note} />
            </>
          )}
        </ActionForm>
      </Fold>
      <Fold label="Keep the record" about={about}>
        <ActionForm
          action={resolveDispute}
          hidden={{ id: dispute.id, decision: "kept" }}
          submit="Keep record"
          buttonClass="btn-secondary"
        >
          {(fields) => (
            <TextBox
              label="Why is the record correct?"
              hint="The business will see this. The record will stay disputed."
              name="note"
              required
              defaultValue={fields.note}
            />
          )}
        </ActionForm>
      </Fold>
    </div>
  );
}
