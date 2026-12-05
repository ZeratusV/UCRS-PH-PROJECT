"use client";

import Link from "next/link";
import { useActionState, useRef } from "react";
import { deleteAccount, logIn, register, requestAccess, saveDisclosure } from "@/app/actions";
import { DisclosureWindow, Options } from "./disclosure-forms";
import { idTypes, industries, institutionTypes, recordTypes, sizes } from "@/lib/options";

// These forms use server actions, so passwords never end up in the page address, even before the page finishes loading.

export function Field({ label, hint, ...props }) {
  return (
    <label className="block font-semibold">
      {label}
      {hint && <span className="block text-sm font-normal text-muted">{hint}</span>}
      <input required className="field font-normal" {...props} />
    </label>
  );
}

// The key makes the menu keep its choice if there's an error. "none" makes it optional and names the empty choice.
export function Choice({ label, hint, name, value = "", none, children }) {
  return (
    <label className="block font-semibold">
      {label}
      {hint && <span className="block text-sm font-normal text-muted">{hint}</span>}
      <select key={value} name={name} required={!none} defaultValue={value} className="field min-h-12 font-normal">
        <option value="" disabled={!none}>
          {none ?? "Choose one"}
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

export const recordOptions = (kind) =>
  options(Object.fromEntries(Object.entries(recordTypes).flatMap(([value, type]) => (type.kind === kind ? [[value, type.label]] : []))));

// The key starts the slide-in again each time the message changes.
export function FormError({ children }) {
  return (
    <p key={String(children)} role="alert" className={`font-semibold text-red ${children ? "feedback-in" : ""}`}>
      {children}
    </p>
  );
}

export function Saved({ show, children }) {
  return (
    <p key={show ? "shown" : "hidden"} role="status" className={`font-semibold text-green ${show ? "feedback-in" : ""}`}>
      {show ? children : ""}
    </p>
  );
}

export function SubmitButton({ pending, children, className = "btn-primary" }) {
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
            hint="Use your business permit if you don't have a DTI registration."
            name="idType"
            value={fields.idType}
          >
            {options(idTypes)}
          </Choice>
          <Field
            label="Registration or permit number"
            hint="Institutions use it to request access."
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
        hint={role === "institution" && "Businesses will see it when you request access."}
        name="email"
        type="email"
        maxLength={254}
        autoComplete="username"
        defaultValue={fields.email}
      />
      <Field
        label="Password"
        hint="At least 10 characters."
        name="password"
        type="password"
        minLength={10}
        maxLength={128}
        autoComplete="new-password"
      />
      {role === "msme" && <DisclosureWindow fields={fields} />}
      <div className="flex items-start gap-3">
        <input id="agree" name="agree" type="checkbox" required defaultChecked={fields.agree === "on"} className="mt-1 size-5 shrink-0 accent-periwinkle" />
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

export function RequestAccessForm() {
  const [state, action, pending] = useActionState(requestAccess, {});
  return (
    <form action={action} className="max-w-xl space-y-3">
      <Field
        label="DTI registration or business permit number"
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
export function ItemAction({ action, id, label, about, confirm, className = "btn-secondary" }) {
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

export function DisclosureSettings({ shared }) {
  const [state, action, pending] = useActionState(saveDisclosure, {});
  return (
    <form action={action} className="max-w-xl space-y-4">
      <Options key={shared.join()} initial={shared} />
      <FormError>{state.error}</FormError>
      <Saved show={state.saved && !pending}>Saved.</Saved>
      <SubmitButton pending={pending} className="btn-secondary">
        Save
      </SubmitButton>
    </form>
  );
}

// The button opens a window that explains what happens. Deleting needs the password and a tick, so it can't happen by accident.
export function DeleteAccountForm({ role }) {
  const dialog = useRef(null);
  const [state, action, pending] = useActionState(deleteAccount, {});
  return (
    <>
      <button type="button" onClick={() => dialog.current.showModal()} className="btn-danger">
        Delete account
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="delete-title"
        className="pop-up m-auto max-h-[calc(100dvh-2rem)] w-[min(40rem,calc(100%-2rem))] overflow-y-auto rounded-lg text-navy backdrop:bg-navy"
      >
        <h2 id="delete-title" className="bg-red px-6 py-5 text-2xl font-bold text-white">
          Delete your account?
        </h2>
        <form action={action} className="space-y-4 p-6">
          <p className="font-semibold">This can&apos;t be undone.</p>
          {role === "institution" ? (
            <ul className="list-disc space-y-2 pl-5">
              <li>Your account and access requests are deleted.</li>
              <li>Records you submitted stay with each business under your institution&apos;s name.</li>
              <li>Your open disputes are closed.</li>
              <li>Businesses can still see when you viewed their profiles.</li>
            </ul>
          ) : (
            <>
              <ul className="list-disc space-y-2 pl-5">
                <li>Your account, profile, records and loans are deleted, including records institutions submitted about your business.</li>
                <li>Every institution loses access right away.</li>
                <li>You are logged out and can&apos;t log in again.</li>
                <li>The host&apos;s backups may keep a copy for a limited time.</li>
              </ul>
              <p>
                To stop one institution from seeing your information and keep your account, cancel its access on the{" "}
                <Link href="/account/access" className="text-link">
                  Access page
                </Link>{" "}
                instead.
              </p>
            </>
          )}
          <Field label="Password" name="password" type="password" maxLength={128} autoComplete="current-password" />
          <label className="flex items-start gap-3">
            <input type="checkbox" required className="mt-1 size-5 shrink-0 accent-red" />I understand my account will be deleted.
          </label>
          <FormError>{state.error}</FormError>
          <div className="flex flex-wrap gap-3">
            <SubmitButton pending={pending} className="btn-danger">
              Delete my account
            </SubmitButton>
            <button type="button" onClick={() => dialog.current.close()} className="btn-secondary">
              Keep my account
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
