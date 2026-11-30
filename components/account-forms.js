"use client";

import Link from "next/link";
import { useActionState } from "react";
import { addRecord, deleteAccount, logIn, register, requestAccess } from "@/app/actions";
import { idTypes, industries, institutionTypes, recordTypes, sizes } from "@/lib/options";

// These forms use server actions, so passwords never end up in the page address, even before the page finishes loading.

function Field({ label, hint, ...props }) {
  return (
    <label className="block font-semibold">
      {label}
      {hint && <span className="block text-sm font-normal text-muted">{hint}</span>}
      <input required className="field font-normal" {...props} />
    </label>
  );
}

// The key makes the menu keep its choice if there's an error.
function Choice({ label, hint, name, value = "", children }) {
  return (
    <label className="block font-semibold">
      {label}
      {hint && <span className="block text-sm font-normal text-muted">{hint}</span>}
      <select key={value} name={name} required defaultValue={value} className="field min-h-12 font-normal">
        <option value="" disabled>
          Choose one
        </option>
        {children}
      </select>
    </label>
  );
}

const options = (list) =>
  Object.entries(list).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));

const recordOptions = (kind) =>
  options(Object.fromEntries(Object.entries(recordTypes).flatMap(([value, type]) => (type.kind === kind ? [[value, type.label]] : []))));

function FormError({ children }) {
  return (
    <p role="alert" className="font-semibold text-red">
      {children}
    </p>
  );
}

function Saved({ show, children }) {
  return (
    <p role="status" className="font-semibold text-green">
      {show ? children : ""}
    </p>
  );
}

function SubmitButton({ pending, children, className = "btn-gold" }) {
  return (
    <button type="submit" disabled={pending} className={`${className} disabled:cursor-wait disabled:opacity-60`}>
      {pending ? "Please wait" : children}
    </button>
  );
}

export function RegisterForm({ role }) {
  const [state, action, pending] = useActionState(register, {});
  const fields = state.fields ?? {};
  return (
    <form action={action} className="panel space-y-5 p-6">
      <input type="hidden" name="role" value={role} />
      {role === "msme" ? (
        <>
          <Field label="Business name" name="businessName" maxLength={120} autoComplete="organization" defaultValue={fields.businessName} />
          <Field label="Owner name" name="ownerName" maxLength={80} autoComplete="name" defaultValue={fields.ownerName} />
          <Choice
            label="Business ID"
            hint="Use your DTI registration. If you don't have one, use your local business (mayor's) permit."
            name="idType"
            value={fields.idType}
          >
            {options(idTypes)}
          </Choice>
          <Field
            label="Registration or permit number"
            hint="Institutions use this number to request access to your records."
            name="idNumber"
            maxLength={60}
            autoComplete="off"
            defaultValue={fields.idNumber}
          />
          <Choice label="Industry" name="industry" value={fields.industry}>
            {options(industries)}
          </Choice>
          <Choice label="Business size" name="size" value={fields.size}>
            {options(sizes)}
          </Choice>
          <Field
            label="Years in business"
            hint="Enter 0 if your business is less than a year old."
            name="yearsOperating"
            type="number"
            inputMode="numeric"
            min="0"
            max="200"
            step="1"
            defaultValue={fields.yearsOperating}
          />
        </>
      ) : (
        <>
          <Field
            label="Institution name"
            name="institutionName"
            maxLength={120}
            autoComplete="organization"
            defaultValue={fields.institutionName}
          />
          <Choice label="Institution type" name="institutionType" value={fields.institutionType}>
            {options(institutionTypes)}
          </Choice>
          <Field
            label="Registration number"
            hint="For example, an SEC registration number. Businesses will see it when you request access."
            name="registrationNo"
            maxLength={60}
            autoComplete="off"
            defaultValue={fields.registrationNo}
          />
        </>
      )}
      <Field
        label="Email address"
        hint={role === "msme" ? "You'll use this to log in." : "You'll use this to log in. Businesses will see it when you request access."}
        name="email"
        type="email"
        maxLength={254}
        autoComplete="username"
        defaultValue={fields.email}
      />
      <Field
        label="Password"
        hint="Use at least 10 characters. Don't reuse a password from another site."
        name="password"
        type="password"
        minLength={10}
        maxLength={128}
        autoComplete="new-password"
      />
      <div className="flex items-start gap-3">
        <input id="agree" name="agree" type="checkbox" required className="mt-1 size-5 shrink-0 accent-periwinkle" />
        <label htmlFor="agree">
          I have read and agree to the{" "}
          <Link href="/privacy" target="_blank" className="text-link">
            privacy notice
          </Link>
          .
        </label>
      </div>
      <FormError>{state.error}</FormError>
      <SubmitButton pending={pending}>Create account</SubmitButton>
    </form>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState(logIn, {});
  return (
    <form action={action} className="panel space-y-5 p-6">
      <Field label="Email address" name="email" type="email" maxLength={254} autoComplete="username" defaultValue={state.fields?.email} />
      <Field label="Password" name="password" type="password" maxLength={128} autoComplete="current-password" />
      <FormError>{state.error}</FormError>
      <SubmitButton pending={pending}>Log in</SubmitButton>
    </form>
  );
}

export function AddRecordForm({ today }) {
  const [state, action, pending] = useActionState(addRecord, {});
  const fields = state.fields ?? {};
  return (
    <form action={action} className="grid items-end gap-5 sm:grid-cols-2">
      <Choice label="Type" hint="Where the money came from or went." name="type" value={fields.type}>
        <optgroup label="Income">{recordOptions("income")}</optgroup>
        <optgroup label="Expenses">{recordOptions("expense")}</optgroup>
      </Choice>
      <Field
        label="Amount (₱)"
        hint="The amount received or paid."
        name="amount"
        type="number"
        inputMode="decimal"
        min="0.01"
        max="9999999999.99"
        step="0.01"
        defaultValue={fields.amount}
      />
      <Field
        label="Date"
        hint="The day the money was received or paid."
        name="date"
        type="date"
        min="2000-01-01"
        max={today}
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
      <div className="space-y-3 sm:col-span-2">
        <FormError>{state.error}</FormError>
        <Saved show={state.saved && !pending}>Record saved.</Saved>
        <SubmitButton pending={pending}>Save record</SubmitButton>
      </div>
    </form>
  );
}

export function RequestAccessForm() {
  const [state, action, pending] = useActionState(requestAccess, {});
  return (
    <form action={action} className="max-w-xl space-y-3">
      <Field
        label="DTI registration or business permit number"
        hint="Ask the business for this number. You can see its records only after it approves your request."
        name="idNumber"
        maxLength={60}
        autoComplete="off"
        defaultValue={state.fields?.idNumber}
      />
      <FormError>{state.error}</FormError>
      <Saved show={state.saved && !pending}>Request sent.</Saved>
      <SubmitButton pending={pending}>Request access</SubmitButton>
    </form>
  );
}

// A one-button form for a single item. If there's a confirm message, it asks first.
export function ItemAction({ action, id, label, about, confirm, className = "btn-plain" }) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" aria-label={`${label}: ${about}`} className={className}>
        {label}
      </button>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState(deleteAccount, {});
  return (
    <form action={action} className="max-w-md space-y-5">
      <Field
        label="Password"
        hint="Enter your password to confirm."
        name="password"
        type="password"
        maxLength={128}
        autoComplete="current-password"
      />
      <FormError>{state.error}</FormError>
      <SubmitButton pending={pending} className="inline-flex min-h-11 items-center rounded-md bg-red px-5 py-2 font-semibold text-white">
        Delete account
      </SubmitButton>
    </form>
  );
}
