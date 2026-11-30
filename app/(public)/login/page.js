import Link from "next/link";
import { PageTitle } from "@/components/ui";

export const metadata = { title: "Log in" };

const accounts = [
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
      <PageTitle title="Choose an account">
        Choose whether to continue as an MSME or an institution. You don&apos;t need a password.
      </PageTitle>
      <div className="grid gap-5 md:grid-cols-2">
        {accounts.map(({ href, name, role, text, action }) => (
          <section key={href} className="panel flex flex-col items-start p-6">
            <h2 className="text-xl font-bold">{name}</h2>
            <p className="text-sm text-muted">{role}</p>
            <p className="mt-4 mb-6 flex-1">{text}</p>
            <Link href={href} className="btn-gold">
              {action}
            </Link>
          </section>
        ))}
      </div>
    </div>
  );
}
