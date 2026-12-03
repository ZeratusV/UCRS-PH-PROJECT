import { formatDate, formatMonth, pesoWhole } from "@/lib/format";
import { consentStatus, monthlyCashFlow, outstandingDebt } from "@/lib/records";
import { AS_OF, consents, DEMO_INSTITUTION, DEMO_MSME, initialState } from "@/lib/sample-data";
import { Badge, InstitutionName } from "./ui";

// Landing page previews. They use the same sample data as the demo, so the numbers always match.
const msme = initialState.msmes.find((m) => m.id === DEMO_MSME);
const records = initialState.records.filter((r) => r.msmeId === DEMO_MSME);
const months = monthlyCashFlow(records);
const latest = months.at(-1);

const THREADS = 42;
const threadColors = ["var(--color-periwinkle)", "var(--color-gold)", "var(--color-navy)"];
// Threads start mixed together, then sort by color into one cord: many sources, one record.
const threads = Array.from({ length: THREADS }, (_, i) => {
  const group = i % 3;
  const startX = 40 + (i * 520) / (THREADS - 1);
  const endX = 300 + (Math.floor(i / 3) + (group * THREADS) / 3 - THREADS / 2) * 4;
  return { d: `M${startX} -10C${startX} 210 ${endX} 150 ${endX} 400V660`, color: threadColors[group] };
});

export function HeroArt() {
  return (
    <div
      role="img"
      aria-label={`Threads from many sources join into one sample profile for ${msme.name}, with a score of ${msme.score.value}`}
      className="relative h-[27rem] overflow-hidden lg:h-auto"
    >
      <svg viewBox="0 0 600 640" preserveAspectRatio="none" className="absolute inset-0 size-full" fill="none">
        {threads.map(({ d, color }) => (
          <path key={d} d={d} pathLength="1" stroke={color} strokeWidth="2" className="thread" />
        ))}
      </svg>
      {/* Tilted on wide screens, like a page lifted off the pile of threads. */}
      <div className="absolute inset-x-4 bottom-8 mx-auto max-w-sm rounded-lg border border-grey/70 bg-white p-5 shadow-raised lg:bottom-16 lg:[transform:perspective(1400px)_rotateX(4deg)_rotateY(-8deg)]">
        <p className="text-sm text-muted">Sample profile</p>
        <p className="font-semibold">{msme.name}</p>
        <div className="mt-4 rounded-md bg-navy p-4 text-white">
          <p className="text-xs text-white/75">Financial Reliability Score</p>
          <p className="mt-1 flex items-baseline justify-between gap-3">
            <span>
              <span className="text-3xl font-bold tabular-nums">{msme.score.value}</span>
              <span className="text-sm text-white/75">/100</span>
            </span>
            <span className="font-semibold">Grade {msme.score.grade}</span>
          </p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/20">
            <div className="score-fill h-full origin-left bg-gold" style={{ "--from": 0, "--to": msme.score.value / 100 }} />
          </div>
        </div>
        <dl className="mt-4 space-y-2 text-sm">
          {[
            ["Net cash flow this month", pesoWhole(latest.net)],
            ["Outstanding debt", pesoWhole(outstandingDebt(records).total)],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3">
              <dt className="text-muted">{label}</dt>
              <dd className="font-semibold whitespace-nowrap tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

export function CashFlowPreview() {
  const top = Math.max(...months.map((m) => m.income));
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">Net cash flow this month</p>
          <p className="text-3xl tracking-tight">{pesoWhole(latest.net)}</p>
        </div>
        <div className="flex gap-4 text-sm">
          <span className="flex items-center gap-2">
            <span className="size-2.5 rounded-sm bg-periwinkle" /> Income
          </span>
          <span className="flex items-center gap-2">
            <span className="size-2.5 rounded-sm bg-red" /> Expenses
          </span>
        </div>
      </div>
      <div className="mt-6 grid grid-cols-6 gap-2 border-t border-grey/70 pt-5">
        {months.map((m, i) => (
          <div key={m.month} className="text-center text-xs text-muted" style={{ "--i": i }}>
            <div className="flex h-36 items-end justify-center gap-0.5 border-b border-grey">
              <span className="bar-grow w-full max-w-5 rounded-t bg-periwinkle" style={{ height: `${(m.income / top) * 100}%` }} />
              <span className="bar-grow w-full max-w-5 rounded-t bg-red" style={{ height: `${(m.expenses / top) * 100}%` }} />
            </div>
            <p className="mt-2">{formatMonth(m.month)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ScorePreview() {
  return (
    <div>
      <p className="text-sm text-white/85">Financial Reliability Score</p>
      <p className="mt-4">
        <span className="text-6xl tracking-tight">{msme.score.value}</span> <span className="text-white/75">/100</span>
      </p>
      <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/20">
        <div className="score-fill h-full origin-left bg-gold" style={{ "--from": 0, "--to": msme.score.value / 100 }} />
      </div>
      <p className="mt-4 font-semibold">
        Grade {msme.score.grade}, {msme.score.label}
      </p>
      <p className="text-sm text-white/85">Sample score</p>
    </div>
  );
}

export function ConsentPreview() {
  return (
    <div>
      <ul className="divide-y divide-grey/70 text-sm">
        {consents
          .filter((c) => c.msmeId === DEMO_MSME)
          .slice(0, 3)
          .map((c) => (
            <li key={c.institutionId} className="py-3 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <InstitutionName id={c.institutionId} />
                <span className="text-muted">Ends {formatDate(c.expires)}</span>
              </div>
            </li>
          ))}
      </ul>
    </div>
  );
}

function RecordSlip({ from, payment, status }) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="font-semibold">{from}</p>
        <Badge>{status}</Badge>
      </div>
      <p className="mt-2 flex justify-between text-sm">
        <span>₱5,000</span>
        <strong>{payment}</strong>
      </p>
    </div>
  );
}

export function DisputePreview() {
  return (
    <div>
      <RecordSlip from="Lender's record" payment="Missed" status="Disputed" />
      <div className="my-4 ml-4 h-8 w-0.5 bg-gold" />
      <RecordSlip from="After review" payment="Paid" status="Verified" />
    </div>
  );
}

export function DocumentsPreview() {
  return (
    <div>
      <ul className="divide-y divide-grey/70 text-sm">
        {initialState.documents.map(({ name, added }) => (
          <li key={name} className="py-3 first:pt-0 last:pb-0">
            <p className="font-semibold break-all">{name}</p>
            <p className="text-muted">Added {formatDate(added)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function InstitutionPreview() {
  return (
    <div>
      <p className="mb-2 font-semibold">Connected MSMEs</p>
      <ul className="divide-y divide-grey/70 text-sm">
        {consents
          .filter((c) => c.institutionId === DEMO_INSTITUTION)
          .slice(0, 3)
          .map((c) => {
            const business = initialState.msmes.find((m) => m.id === c.msmeId);
            return (
              <li key={c.msmeId} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 py-3 last:pb-0 sm:grid-cols-[1fr_auto_2.5rem]">
                <span className="col-span-2 sm:col-span-1">{business.name}</span>
                <span>
                  <Badge>{consentStatus(c.expires, AS_OF)}</Badge>
                </span>
                <strong className="text-right tabular-nums">{business.score.value}</strong>
              </li>
            );
          })}
      </ul>
    </div>
  );
}
