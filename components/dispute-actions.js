"use client";

import { useId, useRef } from "react";
import { formatDate, peso } from "@/lib/format";
import { canDispute } from "@/lib/records";
import { institutions } from "@/lib/sample-data";
import { useDemo } from "./demo-state";
import { Badge } from "./ui";

// children is a function that receives close().
function ModalButton({ label, hint, title, children }) {
  const dialog = useRef(null);
  const titleId = useId();
  return (
    <>
      <button
        type="button"
        aria-label={`${label}: ${hint}`}
        onClick={() => dialog.current.showModal()}
        className="text-link min-h-9 whitespace-nowrap"
      >
        {label}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="pop-up m-auto w-[min(34rem,calc(100%-2rem))] rounded-lg p-6 text-left text-base whitespace-normal text-navy shadow-raised backdrop:bg-navy/60"
      >
        <h2 id={titleId} className="mb-4 text-xl font-bold">
          {title}
        </h2>
        {children(() => dialog.current.close())}
      </dialog>
    </>
  );
}

function RecordSummary({ record }) {
  return (
    <dl className="mb-5 grid grid-cols-2 gap-3 rounded-md bg-canvas p-4 text-sm">
      <div>
        <dt className="text-muted">Due date</dt>
        <dd className="font-semibold">{formatDate(record.date)}</dd>
      </div>
      <div>
        <dt className="text-muted">Amount</dt>
        <dd className="font-semibold">{peso(record.amount)}</dd>
      </div>
      <div>
        <dt className="text-muted">Payment</dt>
        <dd className="font-semibold">{record.payment}</dd>
      </div>
      <div>
        <dt className="text-muted">Record status</dt>
        <dd>
          <Badge>{record.verification}</Badge>
        </dd>
      </div>
    </dl>
  );
}

const outcomeText = {
  open: "Waiting for the institution's review",
  corrected: "Corrected by the institution",
  kept: "Kept by the institution",
};

function DisputeDetails({ record, close }) {
  const { reason, status, note } = record.dispute;
  return (
    <>
      <RecordSummary record={record} />
      <dl className="space-y-4">
        <div>
          <dt className="text-sm text-muted">Reason for the dispute</dt>
          <dd className="break-words">{reason}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Outcome</dt>
          <dd>{outcomeText[status]}</dd>
        </div>
        {note && (
          <div>
            <dt className="text-sm text-muted">Note from {institutions[record.institutionId].name}</dt>
            <dd className="break-words">{note}</dd>
          </div>
        )}
      </dl>
      <button type="button" onClick={close} className="btn-ghost mt-6">
        Close
      </button>
    </>
  );
}

const hintFor = (record) => `${formatDate(record.date)}, ${peso(record.amount)}`;

export function MsmeDisputeAction({ record }) {
  const { openDispute } = useDemo();
  if (!record.dispute && !canDispute(record)) return null;
  const lender = institutions[record.institutionId].name;

  return (
    <ModalButton
      label={record.dispute ? "View dispute" : "Dispute record"}
      hint={hintFor(record)}
      title={record.dispute ? "Dispute details" : "Dispute this record"}
    >
      {(close) =>
        record.dispute ? (
          <DisputeDetails record={record} close={close} />
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const reason = new FormData(event.currentTarget).get("reason");
              if (!reason.trim()) return;
              openDispute(record, reason);
              close();
            }}
          >
            <RecordSummary record={record} />
            <label className="font-semibold">
              What is wrong with this record?
              {/* The pattern check is not available on textarea, so onInput rejects blank text. */}
              <textarea
                name="reason"
                required
                maxLength={500}
                rows={4}
                className="field font-normal"
                onInput={rejectBlank}
                placeholder="Example: I paid on November 14. My receipt number is 10482."
              />
            </label>
            <p className="mt-2 text-sm text-muted">{lender} will see this and review its record.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="submit" className="btn-primary">
                Send dispute
              </button>
              <button type="button" onClick={close} className="btn-ghost">
                Cancel
              </button>
            </div>
          </form>
        )
      }
    </ModalButton>
  );
}

export function InstitutionReviewAction({ record }) {
  const { resolveDispute } = useDemo();
  if (!record.dispute) return null;
  const open = record.dispute.status === "open";

  return (
    <ModalButton
      label={open ? "Review dispute" : "View outcome"}
      hint={hintFor(record)}
      title={open ? "Review this dispute" : "Dispute outcome"}
    >
      {(close) =>
        open ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              if (form.get("outcome") === "kept" && !form.get("note").trim()) return;
              resolveDispute(record, form.get("outcome"), form.get("note"));
              close();
            }}
            onChange={(event) => {
              const { outcome, note } = event.currentTarget.elements;
              note.required = outcome.value === "kept";
              rejectBlank({ currentTarget: note });
            }}
          >
            <RecordSummary record={record} />
            <p className="text-sm text-muted">Reason from the MSME</p>
            <p className="mb-5 break-words">{record.dispute.reason}</p>
            <fieldset className="space-y-2">
              <legend className="mb-2 font-semibold">What did your review find?</legend>
              <label className="flex gap-3 rounded-md border border-grey p-3 has-checked:border-periwinkle">
                <input type="radio" name="outcome" value="corrected" required className="accent-periwinkle" />
                The payment was made. Mark it as paid.
              </label>
              <label className="flex gap-3 rounded-md border border-grey p-3 has-checked:border-periwinkle">
                <input type="radio" name="outcome" value="kept" className="accent-periwinkle" />
                The record is right. Keep it as missed.
              </label>
            </fieldset>
            <label className="mt-5 block font-semibold">
              Note to the MSME <span className="font-normal text-muted">(required if you keep the record)</span>
              <textarea name="note" maxLength={500} rows={3} className="field font-normal" />
            </label>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="submit" className="btn-primary">
                Save decision
              </button>
              <button type="button" onClick={close} className="btn-ghost">
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <DisputeDetails record={record} close={close} />
        )
      }
    </ModalButton>
  );
}

// "required" accepts spaces, so this shows a message when the text is only spaces.
function rejectBlank({ currentTarget: field }) {
  const blank = field.required && field.value && !field.value.trim();
  field.setCustomValidity(blank ? "Enter a few words so the other side can understand." : "");
}
