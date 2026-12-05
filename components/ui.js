import { institutions } from "@/lib/sample-data";

// Two records that match: the lender's behind, the MSME's in front.
export function Logo({ className = "text-white" }) {
  return (
    <span className={`flex items-center gap-3 ${className}`}>
      <svg viewBox="0 0 36 36" className="size-9 shrink-0" aria-hidden="true">
        <rect x="3" y="3" width="20" height="25" rx="3" fill="#5a64bf" stroke="#fff" strokeWidth="1.5" />
        <rect x="13" y="9" width="20" height="24" rx="3" fill="#fff" stroke="#5a64bf" strokeWidth="1.5" />
        <path d="m18 21 4 4 7-8" fill="none" stroke="#971c1c" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="text-xl font-bold tracking-tight whitespace-nowrap">CreditReady</span>
    </span>
  );
}

// A whole number that counts up from "from" when it first shows, in step with the score bar. CSS draws the digits,
// so screen readers get the number from the hidden copy. Browsers without @property show the number without counting.
export function CountUp({ value, from = 0 }) {
  return (
    <>
      <span aria-hidden="true" className="count-up tabular-nums" style={{ "--from": from, "--to": value }} />
      <span className="sr-only">{value}</span>
    </>
  );
}

export function Disclaimer({ className = "" }) {
  return (
    <div className={`space-y-1 text-sm ${className}`}>
      <p>
        <strong>Student prototype.</strong> Not affiliated with any institution shown. Sample accounts use
        real institution names, but their businesses, people, records, scores and disputes are fictional. CreditReady is not
        a lender, a credit bureau or a government website, and its scores are not official credit reports.
      </p>
      <p>A project by Czarina Castor and group.</p>
    </div>
  );
}

// Colors group statuses by meaning: green confirmed, red a problem, gold waiting, periwinkle from an institution.
const badgeStyles = {
  Verified: "border-green/30 bg-green/10 text-green",
  "Institution-reported": "border-transparent bg-periwinkle/15 text-navy",
  "Self-reported": "border-grey bg-mist text-navy",
  Disputed: "border-red/30 bg-red/10 text-red",
  "Unable to verify": "border-red/30 bg-white text-red",
  "Past due": "border-red/30 bg-red/10 text-red",
  "Being verified": "border-gold bg-gold/25 text-navy",
  "Disputed with CIC": "border-gold bg-gold/25 text-navy",
  Missed: "border-red/30 bg-red/10 text-red",
  Active: "border-periwinkle/50 bg-white text-periwinkle",
  "Expiring soon": "border-gold bg-gold/25 text-navy",
  "Waiting for approval": "border-gold bg-gold/25 text-navy",
  "Paid late": "border-gold bg-gold/25 text-navy",
  Open: "border-gold bg-gold/25 text-navy",
};

export function Badge({ children }) {
  return (
    <span
      className={`inline-block rounded-sm border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${badgeStyles[children] ?? "border-grey bg-mist text-navy"}`}
    >
      {children}
    </span>
  );
}

export function InstitutionName({ id }) {
  const institution = institutions[id];
  if (!institution) return <span>Own record</span>;
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span
        aria-hidden="true"
        className="grid size-7 shrink-0 place-items-center rounded-full text-[0.65rem] font-bold text-white"
        style={{ backgroundColor: institution.color }}
      >
        {institution.initials}
      </span>
      {institution.name}
    </span>
  );
}

// A list of labels and values. Each item is [label, value].
export function Details({ items }) {
  return (
    <dl className="grid gap-4 sm:grid-cols-3">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="font-semibold break-words tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function PageTitle({ title, children }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      {children && <p className="mt-1 max-w-[70ch] text-muted">{children}</p>}
    </div>
  );
}

// The title row of a panel. action sits on the right, such as a "View all" link.
export function SectionHeader({ title, description, action, id, className = "" }) {
  return (
    <div className={`section-header flex flex-wrap items-start justify-between gap-x-4 gap-y-2 ${className}`}>
      <div className="min-w-0">
        <h2 id={id} className="text-lg font-bold tracking-tight break-words">
          {title}
        </h2>
        {description && <p className="mt-0.5 max-w-[70ch] text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

// One figure with its label. children goes under the figure; action sits at the bottom, so cards in a row line up.
export function StatCard({ label, value, children, action }) {
  return (
    <section className="panel flex flex-col p-5">
      <h2 className="text-sm font-semibold text-muted">{label}</h2>
      <p className="mt-2 text-2xl font-bold tracking-tight break-words tabular-nums sm:text-3xl">{value}</p>
      {children && <div className="mt-1 text-sm text-muted">{children}</div>}
      {action && <div className="mt-auto pt-3">{action}</div>}
    </section>
  );
}

// A message that needs the reader to act. tone is "gold" for waiting items and "red" for problems.
export function Callout({ title, action, tone = "gold" }) {
  return (
    <section
      className={`panel mb-5 flex flex-wrap items-center justify-between gap-4 border-l-4 p-5 ${tone === "red" ? "border-l-red" : "border-l-gold"}`}
    >
      <h2 className="font-semibold">{title}</h2>
      {action}
    </section>
  );
}

// Stripe-style filter cards. Each option is [label, count].
export function FilterCards({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="rise-in mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {options.map(([option, count]) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={`rounded-lg border bg-white px-4 py-3 text-left shadow-card transition-[border-color,box-shadow,translate] duration-150 hover:-translate-y-0.5 hover:shadow-raised ${
            value === option ? "border-periwinkle ring-1 ring-periwinkle" : "border-grey hover:border-navy"
          }`}
        >
          <span className="block text-sm text-muted">{option}</span>
          <span className="text-xl font-bold tabular-nums">{count}</span>
        </button>
      ))}
    </div>
  );
}
