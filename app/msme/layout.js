import { SampleShell } from "@/components/sample-shell";

export const metadata = { title: "MSME" };

const nav = [
  { href: "/msme", label: "Dashboard" },
  { href: "/msme/transactions", label: "Transaction history" },
  { href: "/msme/debts", label: "Debts and loans" },
  { href: "/msme/accounts", label: "Connected accounts" },
  { href: "/msme/documents", label: "Documents" },
  { href: "/msme/profile", label: "Profile" },
];

export default function MsmeLayout({ children }) {
  return (
    <SampleShell side="msme" nav={nav}>
      {children}
    </SampleShell>
  );
}
