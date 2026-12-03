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
import { RevealOnScroll } from "@/components/reveal-on-scroll";

const features = [
  {
    title: "See cash flow month by month",
    text: "Income and expenses from every source, totalled by month. Money from a loan isn't counted as income.",
    label: "Sample chart of monthly income and expenses",
    visual: <CashFlowPreview />,
    className: "lg:col-span-4",
    surface: "bg-canvas",
  },
  {
    title: "See how the score is calculated",
    text: "A draft score from 0 to 100, with a breakdown of what raised or lowered it.",
    label: "Sample Financial Reliability Score",
    visual: <ScorePreview />,
    className: "lg:col-span-2",
    surface: "mt-4 justify-center bg-navy text-white",
  },
  {
    title: "See which institutions have access",
    text: "Each institution's access lasts two years. You can cancel it sooner.",
    label: "Sample list of institutions and consent end dates",
    visual: <ConsentPreview />,
    className: "lg:col-span-2",
    surface: "bg-canvas",
  },
  {
    title: "Dispute a record",
    text: "If a lender's record is wrong, flag it. The lender corrects it or explains why it stays.",
    label: "Sample payment changing from missed to paid after a review",
    visual: <DisputePreview />,
    className: "lg:col-span-2",
    surface: "bg-canvas",
  },
  {
    title: "Keep track of business documents",
    text: "The sample account lists receipts and registration papers by name. File uploads aren't available yet.",
    label: "Sample list of documents",
    visual: <DocumentsPreview />,
    className: "lg:col-span-2",
    surface: "",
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
  ["0 to 100", "The draft score range, with grades from A to D"],
  ["4 statuses", "Self-reported, institution-reported, disputed or verified"],
];

const samples = [
  {
    href: "/msme",
    role: "MSME",
    name: "Dela Cruz General Merchandise",
    text: "Check the score, then dispute a missed payment.",
    action: "Open the MSME dashboard",
    button: "btn-primary",
  },
  {
    href: "/institution",
    role: "Institution",
    name: "JuanHand",
    text: "See connected businesses and review a dispute.",
    action: "Open the institution dashboard",
    button: "btn-secondary",
  },
];

export default function HomePage() {
  return (
    <>
      <RevealOnScroll />
      <section className="border-b border-grey">
        <div className="frame">
          <div className="grid lg:min-h-[40rem] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <div className="flex flex-col justify-center px-4 pt-14 pb-8 sm:px-8 lg:py-20 lg:pr-6 lg:pl-16">
              <h1 className="text-4xl leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">Credit records for Philippine MSMEs</h1>
              <p className="mt-6 max-w-[42ch] text-lg text-muted sm:text-xl">
                Bring income, expenses and debts together, so lenders see the whole business.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/login#sample-accounts" className="btn-primary">
                  Try a sample account
                </Link>
                <Link href="/register" className="btn-secondary">
                  Register
                </Link>
              </div>
              <p className="mt-4 text-sm text-muted">Sample accounts don&apos;t need a password.</p>
            </div>
            <HeroArt />
          </div>
        </div>
      </section>

      <section id="features" className="scroll-mt-20 bg-mist">
        <div className="frame px-4 py-16 sm:px-8 lg:py-24">
          <h2 className="reveal text-3xl leading-tight tracking-tight sm:text-4xl">Explore PH-UCRS</h2>
          <div className="mt-10 grid gap-4 lg:grid-cols-6">
            {features.map(({ title, text, label, visual, className, surface }) => (
              <article key={title} className={`panel reveal flex min-w-0 flex-col overflow-hidden ${className}`}>
                <div className="p-6 pb-4">
                  <h3 className="text-2xl leading-snug tracking-tight">{title}</h3>
                  <p className="mt-2 max-w-[48ch] text-muted">{text}</p>
                </div>
                <div role="img" aria-label={label} className={`flex flex-1 flex-col p-6 pb-8 ${surface}`}>
                  {visual}
                </div>
              </article>
            ))}
            <article className="panel reveal grid min-w-0 overflow-hidden lg:col-span-6 lg:grid-cols-[2fr_3fr]">
              <div className="p-6 lg:py-10">
                <h3 className="text-2xl leading-snug tracking-tight">Review connected businesses</h3>
                <p className="mt-2 max-w-[40ch] text-muted">Institutions see a business&apos;s score only while its consent is active.</p>
                <Link href="/institution" className="text-link mt-5 inline-flex min-h-11 items-center">
                  View the institution dashboard
                </Link>
              </div>
              <div
                role="img"
                aria-label="Sample list of businesses with their consent status and score"
                className="bg-canvas p-6 lg:p-10"
              >
                <InstitutionPreview />
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="border-y border-grey" aria-labelledby="rules-title">
        <div className="frame grid lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]">
          <h2 id="rules-title" className="px-4 pt-12 pb-2 text-3xl leading-tight tracking-tight sm:px-8 lg:py-12">
            Key rules
          </h2>
          <dl className="grid divide-y divide-grey/70 md:grid-cols-3 md:divide-x md:divide-y-0 lg:border-l lg:border-grey/70">
            {facts.map(([value, meaning]) => (
              <div key={value} className="reveal flex flex-col px-4 py-8 sm:px-8 lg:py-12">
                <dt className="order-2 mt-2 max-w-[28ch] text-muted">{meaning}</dt>
                <dd className="text-4xl tracking-tight tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="how-it-works" className="on-dark scroll-mt-20 bg-navy text-white">
        <div className="mx-auto max-w-[79rem] px-4 py-16 sm:px-8 lg:py-24">
          <h2 className="reveal text-3xl leading-tight tracking-tight sm:text-4xl">How PH-UCRS works</h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-white/25">
            {steps.map(({ title, text, icon }) => (
              <li key={title} className="reveal md:px-8 md:first:pl-0">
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

      <section className="bg-mist" aria-labelledby="samples-title">
        <div className="frame px-4 py-16 sm:px-8 lg:py-20">
          <h2 id="samples-title" className="reveal text-3xl leading-tight tracking-tight sm:text-4xl">
            Try the sample accounts
          </h2>
          <p className="reveal mt-3 text-muted">Changes you make in a sample account reset when you reload the page.</p>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {samples.map(({ href, role, name, text, action, button }) => (
              <article key={href} className="panel reveal flex flex-col items-start p-6 lg:p-8">
                <p className="text-sm font-semibold text-periwinkle">{role}</p>
                <h3 className="mt-1 text-2xl tracking-tight">{name}</h3>
                <p className="mt-2 mb-6 flex-1 text-muted">{text}</p>
                <Link href={href} className={button}>
                  {action}
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
