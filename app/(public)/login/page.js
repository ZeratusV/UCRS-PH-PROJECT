import Link from "next/link";
import { LoginForm } from "@/components/account-forms";
import { PageTitle } from "@/components/ui";

export const metadata = { title: "Log in" };

const samples = [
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
];

export default function LoginPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-4 py-12 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16 lg:py-20">
      <div>
        <PageTitle title="Log in">Use the email and password you registered with.</PageTitle>
        <LoginForm />
        <p className="mt-6">
          New here?{" "}
          <Link href="/register" className="text-link">
            Create an account
          </Link>
        </p>
      </div>

      <section id="sample-accounts" aria-labelledby="sample-title" className="scroll-mt-24 border-t border-grey pt-10 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-16">
        <h2 id="sample-title" className="text-2xl font-bold tracking-tight sm:text-3xl">
          Sample accounts
        </h2>
        <p className="mt-1 mb-6 text-muted">Explore with sample records. You don&apos;t need a password.</p>
        <div className="grid gap-4">
          {samples.map(({ href, name, role, text, action }) => (
            <section key={href} className="panel flex flex-col items-start p-6">
              <p className="text-sm font-semibold text-periwinkle">{role}</p>
              <h3 className="mt-1 text-xl font-bold">{name}</h3>
              <p className="mt-2 mb-5 text-muted">{text}</p>
              <Link href={href} className="btn-secondary">
                {action}
              </Link>
            </section>
          ))}
        </div>
      </section>
    </div>
  );
}
