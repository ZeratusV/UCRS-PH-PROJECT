import Link from "next/link";
import {
  CashFlowPreview,
  ConsentPreview,
  DisputePreview,
  DocumentsPreview,
  HeroArt,
  InstitutionPreview,
  ScorePreview,
} from "@/components/landing-visuals";
import { InstitutionName } from "@/components/ui";
import { institutions } from "@/lib/sample-data";

const features = [
  {
    title: "See cash flow month by month",
    text: "Compare income and expenses without counting loans as income.",
    label: "Sample chart of monthly income and expenses",
    visual: <CashFlowPreview />,
    className: "lg:col-span-4",
    wash: "to-periwinkle/30",
  },
  {
    title: "Understand the score",
    text: "One number and a grade from A to D.",
    label: "Sample Financial Reliability Score",
    visual: <ScorePreview />,
    className: "lg:col-span-2",
    wash: "to-gold/35",
  },
  {
    title: "Know who has access",
    text: "See each institution and when its consent ends.",
    label: "Sample list of institutions and consent end dates",
    visual: <ConsentPreview />,
    className: "lg:col-span-2",
    wash: "to-grey/60",
  },
  {
    title: "Dispute a missed payment",
    text: "Already paid? Ask the lender to review its record.",
    label: "Sample payment changing from missed to paid after a review",
    visual: <DisputePreview />,
    className: "lg:col-span-2",
    wash: "to-periwinkle/30",
  },
  {
    title: "Keep a list of your proof",
    text: "Keep track of receipts and registration papers.",
    label: "Sample list of documents",
    visual: <DocumentsPreview />,
    className: "lg:col-span-2",
    wash: "to-gold/35",
  },
];

const steps = [
  {
    title: "Institutions share data",
    text: "Banks, e-wallets and lenders share records only for businesses that gave consent.",
    icon: "M4 10 16 4l12 6M6 13v10m7-10v10m6-10v10m7-10v10M4 27h24",
  },
  {
    title: "MSMEs keep records",
    text: "Business owners track their income, expenses and debts.",
    icon: "M8 4h16v24H8zM12 10h8m-8 5h8m-8 5h5",
  },
  {
    title: "Score and report",
    text: "Records from both sides come together to help lenders understand the business.",
    icon: "M5 27h22M8 23v-6m8 6V11m8 12V5",
  },
];

const facts = [
  ["2 years", "How long each consent lasts"],
  ["0 to 100", "The score range, with grades from A to D"],
  ["4 statuses", "Self-reported, institution-reported, disputed or verified"],
];

export default function HomePage() {
  return (
    <>
      <section className="border-b border-grey/70 bg-white">
        <div className="frame">
          <div className="grid lg:min-h-[38rem] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <div className="flex flex-col justify-center px-4 pt-14 pb-8 sm:px-8 lg:py-20 lg:pr-6 lg:pl-16">
              <h1 className="text-4xl leading-[1.12] tracking-tight sm:text-5xl">One credit record for every MSME.</h1>
              <p className="mt-3 text-xl leading-snug text-balance text-muted sm:mt-1 sm:text-4xl sm:leading-[1.2] sm:tracking-tight">
                Bring income, expenses and debts together, so lenders can see the whole business.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/login" className="btn-gold">
                  Open the demo
                </Link>
                <Link href="/register" className="btn-plain">
                  Register
                </Link>
              </div>
            </div>
            <HeroArt />
          </div>
          <div className="border-t border-grey/70 px-4 py-6 sm:px-8">
            <p className="text-sm text-muted">
              Institution names used in the demo. <strong className="text-navy">Not partners.</strong>
            </p>
            <ul className="mt-4 flex flex-wrap gap-x-10 gap-y-4 font-semibold lg:justify-between">
              {Object.keys(institutions).map((id) => (
                <li key={id}>
                  <InstitutionName id={id} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="features" className="scroll-mt-4">
        <div className="frame px-4 py-16 sm:px-8 lg:py-24">
          <h2 className="max-w-3xl text-3xl leading-tight tracking-tight">
            One profile, two sides.{" "}
            <span className="text-muted sm:block">MSMEs follow their finances. Institutions see the businesses that gave consent.</span>
          </h2>
          <div className="mt-10 grid gap-4 lg:grid-cols-6">
            {features.map(({ title, text, label, visual, className, wash }) => (
              <article key={title} className={`flex min-w-0 flex-col overflow-hidden rounded-md border border-grey/70 bg-white ${className}`}>
                <div className="p-6 pb-2">
                  <h3 className="text-2xl leading-snug tracking-tight">{title}</h3>
                  <p className="mt-2 text-muted">{text}</p>
                </div>
                <div
                  role="img"
                  aria-label={label}
                  className={`flex flex-1 flex-col justify-center bg-linear-to-b from-white p-6 pb-10 ${wash}`}
                >
                  {visual}
                </div>
              </article>
            ))}
            <article className="grid min-w-0 overflow-hidden rounded-md border border-grey/70 bg-white lg:col-span-6 lg:grid-cols-[2fr_3fr]">
              <div className="p-6 lg:py-10">
                <h3 className="text-2xl leading-snug tracking-tight">Review businesses and disputes</h3>
                <p className="mt-2 text-muted">
                  Institutions can see each score while consent is active, and review disputes about their own records.
                </p>
                <Link href="/institution" className="text-link mt-5 inline-flex min-h-11 items-center">
                  See the institution demo
                </Link>
              </div>
              <div
                role="img"
                aria-label="Sample list of businesses with their consent status and score"
                className="bg-linear-to-br from-white to-periwinkle/40 p-6 lg:p-10"
              >
                <InstitutionPreview />
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="border-y border-grey/70 bg-white">
        <div className="frame">
          <h2 className="px-4 py-14 text-center text-4xl leading-tight tracking-tight sm:text-5xl">Built on clear rules</h2>
          <dl className="grid divide-y divide-grey/70 border-t border-grey/70 md:grid-cols-3 md:divide-x md:divide-y-0">
            {facts.map(([value, meaning]) => (
              <div key={value} className="flex flex-col px-6 py-10 text-center">
                <dt className="order-2 mx-auto mt-2 max-w-[28ch] text-muted">{meaning}</dt>
                <dd className="text-4xl tracking-tight">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="how-it-works" className="on-dark scroll-mt-4 bg-navy text-white">
        <div className="mx-auto max-w-[79rem] px-4 py-16 sm:px-8 lg:py-24">
          <h2 className="max-w-3xl text-3xl leading-tight tracking-tight">
            How PH-UCRS works. <span className="text-white/75 sm:block">From separate records to one clear view.</span>
          </h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-white/25">
            {steps.map(({ title, text, icon }) => (
              <li key={title} className="md:px-8 md:first:pl-0">
                <svg
                  viewBox="0 0 32 32"
                  className="size-10 text-gold"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={icon} />
                </svg>
                <h3 className="mt-5 text-2xl tracking-tight">{title}</h3>
                <p className="mt-2 max-w-[36ch] text-white/85">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-white">
        <div className="frame grid md:grid-cols-2 md:divide-x md:divide-grey/70">
          {[
            ["Try it as an MSME", "Check the score, then dispute a missed payment.", "/msme", "Open the MSME demo"],
            ["Try it as an institution", "See connected businesses and review a dispute.", "/institution", "Open the institution demo"],
          ].map(([title, text, href, action]) => (
            <div key={href} className="px-4 py-12 sm:px-8 lg:py-16">
              <h2 className="text-3xl tracking-tight">{title}</h2>
              <p className="mt-2 mb-6 text-muted">{text}</p>
              <Link href={href} className="btn-plain">
                {action}
              </Link>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
