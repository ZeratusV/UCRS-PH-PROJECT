"use client";

import { AppShell } from "./app-shell";
import { useDemo } from "./demo-state";

// The menu for the sample accounts. It shows the person or institution of the chosen pair, and links to the other side.
export function SampleShell({ side, nav, children }) {
  const { me } = useDemo();
  const msme = side === "msme";
  return (
    <AppShell
      nav={nav}
      user={msme ? me.msmeUser : me.institutionUser}
      switchTo={msme ? { href: "/institution", label: "Switch to institution" } : { href: "/msme", label: "Switch to MSME" }}
    >
      {children}
    </AppShell>
  );
}
