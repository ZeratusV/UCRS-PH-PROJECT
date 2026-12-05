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
import { SampleLink } from "@/components/sample-link";

const features = [
  {
    title: "See cash flow month by month",
    text: "Income and expenses from every source. Loan money isn't counted as income.",
    label: "Sample chart of monthly income and expenses",
    visual: <CashFlowPreview />,
    className: "lg:col-span-4",
    surface: "bg-canvas",
  },
  {
    title: "See what affects your score",
    text: "A score from 0 to 100, with what raised or lowered it and what to work on next.",
    label: "Sample Financial Reliability Score",
    visual: <ScorePreview />,
    className: "lg:col-span-2",
    surface: "mt-4 justify-center bg-navy text-white",
  },
  {
    title: "See which institutions have access",
    text: "Access lasts 18 months unless you cancel it sooner.",
    label: "Sample list of institutions and consent end dates",
    visual: <ConsentPreview />,
    className: "lg:col-span-2",
    surface: "bg-canvas",
  },
  {
    title: "Dispute a record",
    label: "Sample payment changing from missed to paid after a review",
    visual: <DisputePreview />,
    className: "lg:col-span-2",
    surface: "bg-canvas",
  },
  {
    title: "Keep track of business documents",
    text: "A list of receipts and registration papers.",
    label: "Sample list of documents",
    visual: <DocumentsPreview />,
    className: "lg:col-span-2",
    surface: "",
  },
];

const steps = [
  {
    title: "Add your records",
    text: "Record your income, expenses and loans. Lenders you give consent to can add their records too.",
    icon: "M8 4h16v24H8zM12 10h8m-8 5h8m-8 5h5",
  },
  {
    title: "See where you stand",
    text: "Check your score and which factors raised or lowered it.",
    icon: "M5 27h22M8 23v-6m8 6V11m8 12V5",
  },
  {
    title: "Prepare for financing",
    text: "Work on the weak areas and correct wrong records before you apply for a loan.",
    icon: "M4 10 16 4l12 6M6 13v10m7-10v10m6-10v10m7-10v10M4 27h24",
  },
];

const facts = [
  ["18 months", "How long each consent lasts"],
  ["0 to 100", "The score range, with grades from A to D"],
  ["4 statuses", "Self-reported, institution-reported, disputed or verified"],
];

// The five factors and the 300 to 850 range come from Kredit Hero's article on credit scoring in the Philippines
// (kredithero.com/learn/sme-tips), not from the CreditReady score.

const factors = [
  ["Payment history", "Your record of paying loans and other debts. Late or missed payments can lower your score."],
  ["Credit utilization", "How much of your available credit you are using. Keeping balances low compared with your credit limit can help."],
  ["Length of credit history", "How long you have been using credit. A longer history shows lenders more of how you borrow and repay."],
  ["Types of credit", "The kinds of credit you use, such as business loans, credit cards and credit lines."],
  ["Recent credit inquiries", "How often lenders check your credit when you apply for financing. Many applications in a short time can count against you."],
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
            <div className="hero-in flex flex-col justify-center px-4 pt-14 pb-8 sm:px-8 lg:py-20 lg:pr-6 lg:pl-16">
              <h1 className="text-4xl leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">Credit readiness for Philippine MSMEs</h1>
              <p className="mt-6 max-w-[42ch] text-lg text-muted sm:text-xl">
                See your credit score, what is raising or lowering it, and where to improve before you apply for a loan.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/register" className="btn-primary">
                  Create an account
                </Link>
                <Link href="/login#sample-accounts" className="btn-secondary">
                  Try a sample account
                </Link>
              </div>
            </div>
            <HeroArt />
          </div>
        </div>
      </section>

      <section id="features" className="scroll-mt-20 bg-mist">
        <div className="frame px-4 py-16 sm:px-8 lg:py-24">
          <h2 className="reveal text-3xl leading-tight tracking-tight sm:text-4xl">What you can do in CreditReady</h2>
          <div className="mt-10 grid gap-4 lg:grid-cols-6">
            {features.map(({ title, text, label, visual, className, surface }) => (
              <article key={title} className={`panel reveal flex min-w-0 flex-col overflow-hidden ${className}`}>
                <div className="p-6 pb-4">
                  <h3 className="text-2xl leading-snug tracking-tight">{title}</h3>
                  {text && <p className="mt-2 max-w-[48ch] text-muted">{text}</p>}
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
          <h2 className="reveal text-3xl leading-tight tracking-tight sm:text-4xl">How CreditReady works</h2>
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

      <section id="credit-tips" className="scroll-mt-20" aria-labelledby="credit-tips-title">
        <div className="frame grid gap-12 px-4 py-16 sm:px-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16 lg:py-24">
          <div>
            <h2 id="credit-tips-title" className="reveal text-3xl leading-tight tracking-tight sm:text-4xl">
              Understanding your credit score
            </h2>
            <div className="reveal mt-6 max-w-[52ch] space-y-4 text-muted">
              <p>
                A credit score helps lenders judge how a person or business handles credit and repays debt. It is based on
                several factors in their credit history.
              </p>
              <p>
                One common scale runs from 300 to 850, where a higher score means better creditworthiness.
                The CreditReady score is separate. It uses its own scale of 0 to 100 and shows which of your records raised or
                lowered it.
              </p>
            </div>
          </div>
          <div>
            <ol className="grid gap-4 sm:grid-cols-2">
              {factors.map(([title, text], index) => (
                <li key={title} className="panel reveal flex gap-4 p-5 sm:last:col-span-2">
                  <span
                    className="grid size-9 shrink-0 place-items-center rounded-full bg-gold font-semibold text-navy tabular-nums"
                    aria-hidden="true"
                  >
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="font-semibold">{title}</h3>
                    <p className="mt-1 text-muted">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="bg-mist" aria-labelledby="samples-title">
        <div className="frame px-4 py-16 sm:px-8 lg:py-20">
          <h2 id="samples-title" className="reveal text-3xl leading-tight tracking-tight sm:text-4xl">
            Try the sample accounts
          </h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {samples.map(({ href, role, name, text, action, button }) => (
              <article key={href} className="panel reveal flex flex-col items-start p-6 lg:p-8">
                <p className="text-sm font-semibold text-periwinkle">{role}</p>
                <h3 className="mt-1 text-2xl tracking-tight">{name}</h3>
                <p className="mt-2 mb-6 flex-1 text-muted">{text}</p>
                <SampleLink scenario="dispute" href={href} className={button}>
                  {action}
                </SampleLink>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
