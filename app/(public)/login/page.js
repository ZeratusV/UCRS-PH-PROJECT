import Link from "next/link";
import { LoginForm } from "@/components/account-forms";
import { SampleLink } from "@/components/sample-link";
import { PageTitle } from "@/components/ui";

export const metadata = { title: "Log in" };

// Each group is a pair of sample accounts that work with each other.
const groups = [
  {
    title: "Missed payment",
    scenario: "dispute",
    samples: [
      {
        href: "/msme",
        name: "Dela Cruz General Merchandise",
        role: "MSME",
        text: "See the score, cash flow and debts, then dispute a missed payment.",
        action: "Continue as the MSME",
      },
      {
        href: "/institution",
        name: "JuanHand",
        role: "Institution",
        text: "See businesses that gave consent, then review disputes.",
        action: "Continue as the institution",
      },
    ],
  },
  {
    title: "Cash-based business",
    scenario: "cash",
    samples: [
      {
        href: "/msme",
        name: "Aling Rosa's Carinderia",
        role: "MSME",
        text: "One month of cash records, waiting to be verified.",
        action: "Continue as the MSME",
      },
      {
        href: "/institution",
        name: "Dalisay Rural Bank",
        role: "Institution",
        text: "Two connected businesses. Verify the submitted cash records.",
        action: "Continue as the institution",
      },
    ],
  },
];

export default function LoginPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-4 py-12 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16 lg:py-20">
      <div>
        <PageTitle title="Log in" />
        <LoginForm />
        <p className="mt-6">
          New here?{" "}
          <Link href="/register" className="text-link">
            Create an account
          </Link>
        </p>
      </div>

      <section id="sample-accounts" aria-labelledby="sample-title" className="scroll-mt-24 border-t border-grey pt-10 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-16">
        <h2 id="sample-title" className="mb-6 text-2xl font-bold tracking-tight sm:text-3xl">
          Sample accounts
        </h2>
        <div className="space-y-8">
          {groups.map(({ title, scenario, samples }) => (
            <div key={scenario}>
              <h3 className="mb-3 text-sm font-semibold text-muted">{title}</h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                {samples.map(({ href, name, role, text, action }) => (
                  <section key={name} className="panel flex flex-col items-start p-6">
                    <p className="text-sm font-semibold text-periwinkle">{role}</p>
                    <h4 className="mt-1 text-xl font-bold">{name}</h4>
                    <p className="mt-2 mb-5 flex-1 text-muted">{text}</p>
                    <SampleLink scenario={scenario} href={href} className="btn-secondary">
                      {action}
                    </SampleLink>
                  </section>
                ))}
              </div>
            </div>
          ))}
          <div>
            <h3 className="mb-3 text-sm font-semibold text-muted">Regulator</h3>
            <section className="panel flex flex-col items-start p-6">
              <p className="text-sm font-semibold text-periwinkle">Regulator view</p>
              <p className="mt-2 mb-5 text-muted">Anonymized credit statistics across MSMEs.</p>
              <Link href="/regulator" className="btn-secondary">
                Open the regulator view
              </Link>
            </section>
          </div>
        </div>
      </section>
    </div>
  );
}
