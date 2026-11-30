import Link from "next/link";
import { Badge } from "@/components/ui";

const steps = [
  {
    title: "Institutions share data",
    text: "Banks, e-wallets and lenders share records only for businesses that gave consent.",
    icon: "M4 10 16 4l12 6M6 13v10m7-10v10m6-10v10m7-10v10M4 27h24",
  },
  {
    title: "MSMEs keep records",
    text: "Business owners track their income, expenses and debts, and dispute a missed payment they already made.",
    icon: "M8 4h16v24H8zM12 10h8m-8 5h8m-8 5h5",
  },
  {
    title: "Score and report",
    text: "Both sides' records feed one score that helps lenders understand the business.",
    icon: "M5 27h22M8 23v-6m8 6V11m8 12V5",
  },
];

function RecordSlip({ from, date, payment, status, className = "" }) {
  return (
    <div className={`rounded-md bg-white p-4 text-navy ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold">{from}</p>
        <Badge>{status}</Badge>
      </div>
      <p className="mt-3 flex justify-between gap-3 border-t border-grey pt-3 text-sm">
        <span>{date}</span>
        <span>₱5,000</span>
        <strong>{payment}</strong>
      </p>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <section className="ledger bg-periwinkle text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-8 lg:grid-cols-[3fr_2fr] lg:py-24">
          <div>
            <h1 className="text-2xl leading-tight font-extrabold text-navy uppercase sm:text-5xl">
              <span className="block w-fit bg-white px-3 py-1">One credit record</span>{" "}
              <span className="mt-2 block w-fit bg-white px-3 py-1">for every MSME</span>
            </h1>
            <div className="on-dark mt-5 max-w-xl border border-white/70 bg-navy p-5 sm:p-6">
              <p className="text-lg leading-relaxed">
                PH-UCRS brings a small business&apos;s records together, so lenders can see how it earns, spends and
                repays.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-5">
                <Link href="/login" className="btn-gold">
                  Open the demo
                </Link>
                <Link href="/register" className="font-semibold underline underline-offset-4">
                  Register
                </Link>
              </div>
            </div>
          </div>
          <div role="group" aria-label="Example: two records that disagree become one verified record" className="max-w-md">
            <RecordSlip from="Lender's record" date="Due Nov 15" payment="Missed" status="Institution-reported" />
            <RecordSlip from="MSME's record" date="Nov 14" payment="Paid" status="Self-reported" className="mt-2 ml-6" />
            <div className="ml-12 h-6 border-l-2 border-gold" />
            <RecordSlip from="After review" date="Due Nov 15" payment="Paid" status="Verified" className="border-l-8 border-gold" />
          </div>
        </div>
      </section>

      <section className="bg-navy text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-8">
          <h2 className="text-2xl font-semibold sm:text-3xl">How PH-UCRS works</h2>
          <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-white/25">
            {steps.map(({ title, text, icon }) => (
              <li key={title} className="text-center md:px-8">
                <span className="mx-auto grid size-16 place-items-center rounded-full bg-white text-navy">
                  <svg viewBox="0 0 32 32" className="size-8" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={icon} />
                  </svg>
                </span>
                <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                <p className="mx-auto mt-2 max-w-[36ch] text-white/85">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-8 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold">For MSMEs</h2>
          <p className="mt-3 max-w-[55ch] text-muted">
            See your cash flow, debts and score in one place. Check who can see your records, when their consent ends and
            who viewed your profile.
          </p>
        </div>
        <div>
          <h2 className="text-2xl font-bold">For institutions</h2>
          <p className="mt-3 max-w-[55ch] text-muted">
            See the scores of businesses that gave consent, and review disputes about the records you reported.
          </p>
        </div>
      </section>
    </>
  );
}
