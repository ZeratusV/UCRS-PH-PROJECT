import { AppShell } from "@/components/app-shell";

export const metadata = { title: "Institution" };

const nav = [
  { href: "/institution", label: "Connected MSMEs" },
  { href: "/institution/records", label: "Record review" },
];

export default function InstitutionLayout({ children }) {
  return (
    <AppShell
      nav={nav}
      user={{ name: "JuanHand (demo)", detail: "Digital lender" }}
      switchTo={{ href: "/msme", label: "Switch to MSME" }}
    >
      {children}
    </AppShell>
  );
}
