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
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-8">
      <div className="max-w-xl">
        <PageTitle title="Log in">Use the email and password you registered with.</PageTitle>
        <LoginForm />
        <p className="mt-6">
          New here?{" "}
          <Link href="/register" className="text-link">
            Create an account
          </Link>
        </p>
      </div>

      <section className="mt-12 border-t border-grey pt-10">
        <h2 className="text-2xl font-bold tracking-tight">Sample accounts</h2>
        <p className="mt-1 mb-6 text-muted">Explore with sample records. You don&apos;t need a password.</p>
        <div className="grid gap-5 md:grid-cols-2">
          {samples.map(({ href, name, role, text, action }) => (
            <section key={href} className="panel flex flex-col items-start p-6">
              <h3 className="text-xl font-bold">{name}</h3>
              <p className="text-sm text-muted">{role}</p>
              <p className="mt-4 mb-6 flex-1">{text}</p>
              <Link href={href} className="btn-plain">
                {action}
              </Link>
            </section>
          ))}
        </div>
      </section>
    </div>
  );
}
