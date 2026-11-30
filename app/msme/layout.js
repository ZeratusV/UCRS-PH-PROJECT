import { AppShell } from "@/components/app-shell";

export const metadata = { title: "MSME" };

const nav = [
  { href: "/msme", label: "Dashboard" },
  { href: "/msme/transactions", label: "Transaction history" },
  { href: "/msme/debts", label: "Debts and loans" },
  { href: "/msme/accounts", label: "Connected accounts" },
  { href: "/msme/documents", label: "Documents" },
];

export default function MsmeLayout({ children }) {
  return (
    <AppShell
      nav={nav}
      user={{ name: "Juan Dela Cruz", detail: "juan.dc@example.com" }}
      switchTo={{ href: "/institution", label: "Switch to institution" }}
    >
      {children}
    </AppShell>
  );
}
