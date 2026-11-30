import { AppShell } from "@/components/app-shell";
import { requireAccount } from "@/lib/session";

export const metadata = { title: "My account" };

const nav = {
  msme: [
    { href: "/account", label: "Dashboard" },
    { href: "/account/records", label: "Records" },
    { href: "/account/access", label: "Access" },
    { href: "/account/settings", label: "Settings" },
  ],
  institution: [
    { href: "/account", label: "Businesses" },
    { href: "/account/settings", label: "Settings" },
  ],
};

export default async function AccountLayout({ children }) {
  const account = await requireAccount();
  return (
    <AppShell nav={nav[account.role]} user={{ name: account.name, detail: account.email }}>
      {children}
    </AppShell>
  );
}
