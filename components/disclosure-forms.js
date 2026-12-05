"use client";

import { useEffect, useRef, useState } from "react";
import { ALL, DISCLOSURE, REQUIRED, sharedNames } from "@/lib/disclosure";
import { hasAgreed, PRIVACY_AGREED } from "./privacy-gate";

const details = {
  income: "Sales and other income.",
  expenses: "Inventory, rent, utilities, salaries and other expenses.",
  loans: "Loans you received: the amount, purpose and release date.",
  repayments: "Installments and whether each was paid. Always shared.",
};

// Debt repayment is ticked and locked. The server adds it again, because a disabled box isn't sent.
// The boxes aren't controlled, because a form resets to its starting values after it is sent. Give this a new key to start again.
export function Options({ initial, onChange }) {
  return (
    <fieldset
      className="space-y-3"
      onChange={(event) => onChange?.(ALL.filter((key) => event.currentTarget.elements[`share_${key}`].checked))}
    >
      <legend className="sr-only">Information you share</legend>
      {ALL.map((key) => {
        const locked = key === REQUIRED;
        return (
          <label key={key} className={`flex items-start gap-3 rounded-md border border-grey p-3 ${locked ? "bg-mist" : "bg-white"}`}>
            <input
              type="checkbox"
              name={`share_${key}`}
              defaultChecked={initial.includes(key)}
              disabled={locked}
              className="mt-1 size-5 shrink-0 accent-periwinkle"
            />
            <span>
              <span className="block font-semibold">
                {DISCLOSURE[key]}
                {locked && <span className="ml-2 text-sm font-normal text-muted">Required</span>}
              </span>
              <span className="block text-sm text-muted">{details[key]}</span>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

// Opens after the privacy notice is agreed to, and sits inside the registration form so its choices are sent with it.
export function DisclosureWindow({ fields = {} }) {
  const dialog = useRef(null);
  // After an error, the form sends back what was typed, so the boxes start from that.
  const initial = ALL.filter((key) => key === REQUIRED || fields[`share_${key}`] === "on");
  const [value, setValue] = useState(initial);

  useEffect(() => {
    const open = () => {
      if (dialog.current.open) return;
      dialog.current.showModal();
      dialog.current.querySelector("h2").focus();
    };
    if (hasAgreed()) open();
    else window.addEventListener(PRIVACY_AGREED, open, { once: true });
    return () => window.removeEventListener(PRIVACY_AGREED, open);
  }, []);

  return (
    <>
      <p>
        <span className="font-semibold">Information you share: </span>
        {sharedNames(value).join(", ")}.{" "}
        <button type="button" onClick={() => dialog.current.showModal()} className="text-link inline-flex min-h-11 items-center">
          Change
        </button>
      </p>
      <dialog
        ref={dialog}
        aria-labelledby="disclosure-title"
        onCancel={(event) => event.preventDefault()}
        // No fade, because it opens just as the privacy window closes. A fade would show the page through it.
        className="m-auto max-h-[calc(100dvh-2rem)] w-[min(40rem,calc(100%-2rem))] overflow-y-auto rounded-lg text-navy backdrop:bg-navy"
      >
        <h2 id="disclosure-title" tabIndex={-1} className="bg-navy px-6 py-5 text-2xl font-bold text-white outline-none">
          Information you share
        </h2>
        <div className="space-y-4 p-6">
          <p>
            When you approve an institution, it can see only what you choose here. This is separate from the privacy notice, and
            you can change it later in Settings.
          </p>
          <Options key={initial.join()} initial={initial} onChange={setValue} />
          <button type="button" onClick={() => dialog.current.close()} className="btn-primary">
            Continue
          </button>
        </div>
      </dialog>
    </>
  );
}
