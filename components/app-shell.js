"use client";

import Link from "next/link";
import { logOut } from "@/app/actions";
import { usePathname } from "next/navigation";
import { AS_OF } from "@/lib/sample-data";
import { formatDate } from "@/lib/format";
import { useDemo } from "./demo-state";
import { Disclaimer, Logo } from "./ui";

// Sample accounts pass switchTo. Registered accounts leave it out and get a Log out button.
export function AppShell({ nav, user, switchTo, children }) {
  const pathname = usePathname();
  const { notice, clearNotice } = useDemo();

  const accountAction = switchTo ? (
    <Link href={switchTo.href} onClick={clearNotice} className="text-sm font-semibold underline underline-offset-4">
      {switchTo.label}
    </Link>
  ) : (
    <form action={logOut}>
      <button type="submit" className="min-h-9 text-sm font-semibold underline underline-offset-4">
        Log out
      </button>
    </form>
  );

  return (
    <div className="lg:pl-64 print:pl-0">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2"
      >
        Skip to main content
      </a>
      <aside className="on-dark print:hidden bg-navy text-white lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:overflow-y-auto">
        <div className="flex items-center justify-between gap-4 p-4 lg:block lg:p-6">
          <Link href="/" aria-label="PH-UCRS home" className="inline-block">
            <Logo />
          </Link>
          <p className="mt-3 hidden text-sm text-white/75 lg:block">Philippine Universal Credit Record System</p>
          <div className="lg:hidden">{accountAction}</div>
        </div>
        <nav aria-label="Main" className="px-4 pb-3 lg:flex-1 lg:px-3">
          <ul className="flex flex-wrap gap-1 lg:flex-col">
            {nav.map(({ href, label }) => {
              const active = pathname === href;
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={clearNotice}
                    aria-current={active ? "page" : undefined}
                    className={`block rounded-md px-3 py-2.5 text-sm lg:text-base ${
                      active ? "bg-periwinkle font-semibold text-white" : "text-white/85 hover:bg-white/10"
                    }`}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="hidden border-t border-white/20 p-6 lg:block">
          <p className="font-semibold">{user.name}</p>
          <p className="text-sm break-words text-white/75">{user.detail}</p>
          <div className="mt-3">{accountAction}</div>
        </div>
      </aside>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8 print:p-0">
        <div role="status">
          {notice && (
            <div className="notice mb-6 flex items-center justify-between gap-4 rounded-lg border-l-4 border-periwinkle bg-white px-4 py-3 shadow-sm">
              <p>{notice}</p>
              <button type="button" onClick={clearNotice} className="text-link min-h-11 px-2">
                Dismiss
              </button>
            </div>
          )}
        </div>
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <footer className="mt-10 border-t border-grey pt-5 text-muted print:mt-3 print:pt-2">
          <Disclaimer className="print:text-xs" />
          <p className="mt-2 text-sm print:hidden">
            {switchTo
              ? `Sample data as of ${formatDate(AS_OF)}. Changes reset when you reload the page.`
              : "Your information is saved to your account."}{" "}
            <Link href="/privacy" className="text-link">
              Privacy notice
            </Link>
          </p>
        </footer>
      </div>
    </div>
  );
}
