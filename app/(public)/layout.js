import Link from "next/link";
import { PublicMenu } from "@/components/public-menu";
import { PublicSampleBadge } from "@/components/public-sample-badge";
import { Disclaimer, Logo } from "@/components/ui";

const links = [
  ["/#features", "Features"],
  ["/#how-it-works", "How it works"],
  ["/#credit-tips", "Credit scores"],
  ["/privacy", "Privacy notice"],
];

const navLink = "inline-flex min-h-11 items-center whitespace-nowrap text-muted hover:text-navy transition-colors duration-100";

export default function PublicLayout({ children }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="site-header sticky top-0 z-40 border-b border-grey bg-canvas/85 backdrop-blur-md print:static">
        <div className="relative mx-auto flex max-w-[79rem] items-center justify-between gap-3 px-4 py-2.5 sm:px-8">
          <div className="flex items-center gap-10">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Link href="/" aria-label="CreditReady home">
                <Logo className="text-navy" />
              </Link>
              <PublicSampleBadge />
            </div>
            <nav aria-label="Main" className="hidden gap-7 lg:flex">
              {links.map(([href, label]) => (
                <Link key={href} href={href} className={navLink}>
                  {label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/register" className="btn-ghost hidden px-4 sm:inline-flex">
              Create an account
            </Link>
            <Link href="/login" className="btn-primary px-4">
              Log in
            </Link>
            <PublicMenu links={links} />
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="on-dark bg-navy text-white">
        <div className="mx-auto grid max-w-[79rem] gap-8 px-4 py-12 sm:px-8 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div>
            <Logo />
            <p className="mt-3 mb-4 text-white/75">Credit readiness for Philippine MSMEs</p>
            <Disclaimer className="max-w-[72ch] text-white/85" />
          </div>
          <nav aria-label="Footer" className="md:justify-self-end">
            <ul className="space-y-1">
              {[...links, ["/login", "Log in"], ["/register", "Create an account"]].map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="inline-flex min-h-11 items-center text-white/85 underline-offset-4 hover:text-white hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </footer>
    </div>
  );
}
