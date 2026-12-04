import { SampleShell } from "@/components/sample-shell";

export const metadata = { title: "Institution" };

const nav = [
  { href: "/institution", label: "Connected MSMEs" },
  { href: "/institution/records", label: "Record review" },
];

export default function InstitutionLayout({ children }) {
  return (
    <SampleShell side="institution" nav={nav}>
      {children}
    </SampleShell>
  );
}
