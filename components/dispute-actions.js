"use client";

import { useId, useRef } from "react";
import { formatDate, formatMonth, peso } from "@/lib/format";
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

const total = (records, kind) => records.filter((r) => r.kind === kind).reduce((sum, r) => sum + r.amount, 0);

// One month of an MSME's own records, which the institution checks together.
export function SubmissionReview({ submission }) {
  const { records, msmes, reviewSubmission } = useDemo();
  const own = records.filter((r) => r.submissionId === submission.id).sort((a, b) => a.date.localeCompare(b.date));
  const msme = msmes.find((m) => m.id === submission.msmeId);
  const pending = submission.status === "Being verified";
  const about = `${msme.name}, ${formatMonth(submission.period)}`;

  return (
    <li className="py-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-bold">{msme.name}</h3>
          <p className="text-muted">
            {formatMonth(submission.period)}: {submission.file}
          </p>
          <p className="text-sm text-muted">Submitted {formatDate(submission.submitted)}</p>
        </div>
        <Badge>{submission.status}</Badge>
      </div>
      <p className="mt-3">
        Self-reported sales <strong className="tabular-nums">{peso(total(own, "income"))}</strong>, expenses{" "}
        <strong className="tabular-nums">{peso(total(own, "expense"))}</strong>.
      </p>
      <details className="mt-2">
        <summary aria-label={`Records in ${about}`} className="text-link cursor-pointer py-2.5">
          {own.length} records
        </summary>
        <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label={`Records in ${about}`}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {own.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap">{formatDate(r.date)}</td>
                  <td>{r.description}</td>
                  <td className="text-right tabular-nums">
                    {r.kind === "income" ? "+" : "−"}
                    {peso(r.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      {pending ? (
        <div className="mt-2 flex flex-wrap gap-x-5">
          <ModalButton label="Mark as verified" hint={about} title="Mark these records as verified">
            {(close) => (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  reviewSubmission(submission.id, "verified", "");
                  close();
                }}
              >
                <p>
                  You checked the {own.length} records from {msme.name} against the sales book and receipts. They will show as verified.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button type="submit" className="btn-primary">
                    Mark as verified
                  </button>
                  <button type="button" onClick={close} className="btn-ghost">
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </ModalButton>
          <ModalButton label="Unable to verify" hint={about} title="Unable to verify these records">
            {(close) => (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  const reason = new FormData(event.currentTarget).get("reason");
                  if (!reason.trim()) return;
                  reviewSubmission(submission.id, "unable", reason);
                  close();
                }}
              >
                <label className="font-semibold">
                  Why can&apos;t you verify them?
                  <textarea name="reason" required maxLength={500} rows={4} className="field font-normal" onInput={rejectBlank} />
                </label>
                <p className="mt-2 text-sm text-muted">The business will see this. Its records stay as it reported them.</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button type="submit" className="btn-primary">
                    Save
                  </button>
                  <button type="button" onClick={close} className="btn-ghost">
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </ModalButton>
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted">
          {submission.status === "Verified" ? `Verified ${formatDate(submission.reviewed)}.` : `Unable to verify, ${formatDate(submission.reviewed)}: ${submission.reason}`}
        </p>
      )}
    </li>
  );
}

// "required" accepts spaces, so this shows a message when the text is only spaces.
function rejectBlank({ currentTarget: field }) {
  const blank = field.required && field.value && !field.value.trim();
  field.setCustomValidity(blank ? "Enter a few words so the other side can understand." : "");
}
