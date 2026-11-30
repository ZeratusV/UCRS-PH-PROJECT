"use client";

import Link from "next/link";
import { useState } from "react";
import { PageTitle } from "@/components/ui";

// shortcut: nothing is sent or saved, connect this form when real accounts are added
export default function RegisterPage() {
  const [done, setDone] = useState(false);

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-8">
      <title>Register | PH-UCRS</title>
      <PageTitle title="Register">
        Try the registration form with made-up details. Nothing you enter is saved or sent.
      </PageTitle>
      <div role="status">
        {done && (
          <div className="panel p-6">
            <h2 className="text-xl font-bold">You reached the end of the demo form</h2>
            <p className="mt-2 mb-5">No account was created. Choose a demo account to keep exploring.</p>
            <Link href="/login" className="btn-gold">
              Choose a demo account
            </Link>
          </div>
        )}
      </div>
      {!done && (
        <form
          className="panel space-y-5 p-6"
          onSubmit={(event) => {
            event.preventDefault();
            setDone(true);
          }}
        >
          <fieldset>
            <legend className="mb-2 font-semibold">Account type</legend>
            <div className="flex flex-wrap gap-6">
              <label className="flex min-h-11 items-center gap-2">
                <input type="radio" name="type" value="msme" required className="accent-periwinkle" /> MSME
              </label>
              <label className="flex min-h-11 items-center gap-2">
                <input type="radio" name="type" value="institution" className="accent-periwinkle" /> Institution
              </label>
            </div>
          </fieldset>
          <label className="block font-semibold">
            Business or institution name
            <input name="name" required maxLength={120} autoComplete="off" className="field font-normal" />
          </label>
          <label className="block font-semibold">
            Email address
            <input
              name="email"
              type="email"
              required
              autoComplete="off"
              placeholder="name@example.com"
              className="field font-normal"
            />
          </label>
          <div className="flex items-start gap-3">
            <input id="agree" type="checkbox" required className="mt-1 size-5 shrink-0 accent-periwinkle" />
            <label htmlFor="agree">
              I have read and agree to the{" "}
              <Link href="/privacy" className="text-link">
                privacy notice
              </Link>
              .
            </label>
          </div>
          <button type="submit" className="btn-gold">
            Finish demo form
          </button>
        </form>
      )}
    </div>
  );
}
