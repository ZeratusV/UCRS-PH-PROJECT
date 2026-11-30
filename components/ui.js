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
      <span className="text-xl font-bold tracking-tight whitespace-nowrap">PH-UCRS</span>
    </span>
  );
}

export function Disclaimer({ className = "" }) {
  return (
    <div className={`space-y-1 text-sm ${className}`}>
      <p>
        <strong>Student prototype.</strong> Not affiliated with any institution shown. Sample accounts use
        real institution names, but their businesses, people, records, scores and disputes are fictional. This is not a
        government website.
      </p>
      <p>A project by Czarina Castor and group.</p>
    </div>
  );
}

const badgeStyles = {
  Verified: "bg-green/10 text-green",
  "Institution-reported": "bg-periwinkle/15 text-navy",
  "Self-reported": "bg-grey/50 text-navy",
  Disputed: "bg-red/10 text-red",
  Missed: "bg-red/10 text-red",
  Active: "bg-periwinkle/15 text-navy",
  "Expiring soon": "bg-gold/30 text-navy",
  "Paid late": "bg-gold/30 text-navy",
  Open: "bg-gold/30 text-navy",
  Draft: "bg-gold text-navy",
};

export function Badge({ children }) {
  return (
    <span
      className={`inline-block rounded px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${badgeStyles[children] ?? "bg-grey/50 text-navy"}`}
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
          <dd className="font-semibold break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function PageTitle({ title, children }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-1 max-w-[70ch] text-muted">{children}</p>
    </div>
  );
}

// Stripe-style filter cards. Each option is [label, count].
export function FilterCards({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {options.map(([option, count]) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={`rounded-lg border bg-white px-4 py-3 text-left ${
            value === option ? "border-periwinkle ring-1 ring-periwinkle" : "border-grey hover:border-navy"
          }`}
        >
          <span className="block text-sm text-muted">{option}</span>
          <span className="text-xl font-bold">{count}</span>
        </button>
      ))}
    </div>
  );
}
