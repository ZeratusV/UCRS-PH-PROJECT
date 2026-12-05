"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

// Change this when the privacy notice changes, so everyone is asked to agree again.
const VERSION = "2026-12-04-consent";
const KEY = "ph-ucrs-privacy-agreed";
// Tells the window that follows the notice, such as the one for choosing what to share, that it can open.
export const PRIVACY_AGREED = "ph-ucrs:privacy-agreed";

export function hasAgreed() {
  try {
    return localStorage.getItem(KEY) === VERSION;
  } catch {
    return false;
  }
}

// The first screen visitors see. Registering also needs its own agreement, which the server checks and saves.
export function PrivacyGate() {
  const dialog = useRef(null);
  const agreed = useRef(false);
  // The full notice must be readable before someone agrees to it.
  const onNotice = usePathname() === "/privacy";

  // Starts at the title. Otherwise, small screens would jump down to the first link.
  function show() {
    dialog.current.showModal();
    dialog.current.querySelector("h2").focus();
  }

  useEffect(() => {
    if (onNotice) dialog.current.close();
    else if (!agreed.current && !hasAgreed() && !dialog.current.open) show();
  }, [onNotice]);

  function agree(event) {
    event.preventDefault();
    agreed.current = true;
    try {
      localStorage.setItem(KEY, VERSION);
    } catch {
      // If the browser can't save this, it lasts until the page reloads.
    }
    dialog.current.close();
    window.dispatchEvent(new Event(PRIVACY_AGREED));
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="privacy-gate-title"
      onCancel={(event) => event.preventDefault()}
      // Some browsers still close the pop-up if Escape is pressed twice.
      onClose={() => {
        if (!agreed.current && dialog.current && window.location.pathname !== "/privacy") show();
      }}
      className="pop-up m-auto max-h-[calc(100dvh-2rem)] w-[min(40rem,calc(100%-2rem))] overflow-y-auto rounded-lg text-navy backdrop:bg-navy"
    >
      <h2 id="privacy-gate-title" tabIndex={-1} className="bg-navy px-6 py-5 text-2xl font-bold text-white outline-none">
        Data Privacy Notice
      </h2>
      <form onSubmit={agree} className="space-y-4 p-6">
        <p>
          CreditReady is a student prototype. This notice explains how it handles personal information under the Data Privacy
          Act of 2012 (Republic Act No. 10173).
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>If you register, we save your account details and the records you add.</li>
          <li>We use them to run your account and test the project.</li>
          <li>Institutions can see an MSME&apos;s profile and records only while it allows them to.</li>
          <li>You can delete your account and its data at any time.</li>
        </ul>
        <p>
          <a href="/privacy" className="text-link">
            Read the full privacy notice
          </a>
        </p>
        <label className="flex items-start gap-3 font-semibold">
          <input type="checkbox" required className="mt-1 size-5 shrink-0 accent-periwinkle" />I have read and agree
        </label>
        <button type="submit" className="btn-primary">
          Continue
        </button>
      </form>
    </dialog>
  );
}
