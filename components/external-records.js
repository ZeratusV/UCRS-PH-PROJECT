"use client";

import { CIC_DISPUTE_URL } from "@/lib/cic";
import { formatDate, pesoWhole } from "@/lib/format";
import { useDemo } from "./demo-state";
import { Badge, Details, SectionHeader } from "./ui";

// Fictional DTI and CIC records. They are only used on the sample accounts, and CreditReady is not connected to either.

export function DtiPanel({ record }) {
  return (
    <section className="panel mb-5 p-5">
      <SectionHeader title="DTI registration" className="mb-4" />
      <Details
        items={[
          ["Registered name", record.name],
          ["Registration number", record.number],
          ["Scope", record.scope],
          ["Registered", formatDate(record.registered)],
          ["Valid until", formatDate(record.validUntil)],
          ["Status", <Badge key="status">{record.status}</Badge>],
        ]}
      />
    </section>
  );
}

const dot = { ok: "bg-green", late: "bg-gold", missed: "bg-red", none: "bg-grey" };

function PaymentStrip({ payments }) {
  const count = (kind) => payments.filter((p) => p === kind).length;
  return (
    <div>
      <div className="flex gap-1" aria-hidden="true">
        {payments.map((payment, i) => (
          <span key={i} className={`size-3 rounded-xs ${dot[payment]}`} />
        ))}
      </div>
      <p className="mt-1 text-xs text-muted">
        Last 12 months: {count("ok")} on time, {count("late")} late, {count("missed")} missed
      </p>
    </div>
  );
}

// What the user did about an account is their own note. CIC decides the outcome, so nothing here resolves by itself.
function CicDispute({ id, lender }) {
  const { cicDisputes, markCicDispute } = useDemo();
  const status = cicDisputes[id];
  if (status === "resolved") {
    return (
      <p>
        <Badge>Resolved by CIC</Badge> <span className="text-sm text-muted">Reported by you</span>
      </p>
    );
  }
  if (status === "disputed") {
    return (
      <div className="flex flex-wrap items-center gap-x-4">
        <p>
          <Badge>Disputed with CIC</Badge> <span className="text-sm text-muted">Reported by you</span>
        </p>
        <button type="button" aria-label={`Mark as resolved by CIC: ${lender}`} onClick={() => markCicDispute(id, "resolved")} className="text-link min-h-9">
          Mark as resolved by CIC
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-x-5">
      <a
        href={CIC_DISPUTE_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Dispute with CIC, opens the CIC website: ${lender}`}
        className="text-link inline-flex min-h-9 items-center"
      >
        Dispute with CIC
      </a>
      <button type="button" aria-label={`Mark as disputed with CIC: ${lender}`} onClick={() => markCicDispute(id, "disputed")} className="text-link min-h-9">
        Mark as disputed
      </button>
    </div>
  );
}

export function CicPanel({ data }) {
  const balance = data.accounts.reduce((sum, a) => sum + a.balance, 0);
  return (
    <section className="panel mb-5 p-5">
      <SectionHeader title="CIC credit information" />
      {data.accounts.length === 0 ? (
        <p className="mt-4 text-muted">No credit accounts on file.</p>
      ) : (
        <>
          <p className="mt-4">
            Balance across these accounts: <strong className="tabular-nums">{pesoWhole(balance)}</strong>
          </p>
          <ul className="divide-y divide-grey/60">
            {data.accounts.map((account) => (
              <li key={account.id} className="grid gap-3 py-4 md:grid-cols-[minmax(0,1fr)_auto]">
                <div className="min-w-0">
                  <p className="font-semibold">{account.lender}</p>
                  <p className="text-sm text-muted">
                    {account.type}, opened {formatDate(account.opened)}. Balance {pesoWhole(account.balance)}.
                  </p>
                  <div className="mt-2">
                    <PaymentStrip payments={account.payments} />
                  </div>
                  <div className="mt-2">
                    <CicDispute id={account.id} lender={account.lender} />
                  </div>
                </div>
                <div className="md:text-right">
                  <Badge>{account.status}</Badge>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <h3 className="mt-5 text-base font-bold">Inquiries</h3>
      {data.inquiries.length === 0 ? (
        <p className="mt-1 text-muted">No inquiries.</p>
      ) : (
        <ul className="mt-1 divide-y divide-grey/60">
          {data.inquiries.map((inquiry) => (
            <li key={inquiry.id} className="flex flex-wrap justify-between gap-2 py-2">
              <span>{inquiry.lender}</span>
              <span className="text-sm text-muted">{formatDate(inquiry.date)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
