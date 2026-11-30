"use client";

import { createContext, useContext, useState } from "react";
import { openDispute, resolveDispute } from "@/lib/records";
import { AS_OF, DEMO_MSME, initialState, institutions } from "@/lib/sample-data";

const DemoContext = createContext(null);

// shortcut: changes live in this tab and reset on reload, replace with the database when real accounts are added
export function DemoProvider({ children }) {
  const [state, setState] = useState(initialState);

  const actions = {
    openDispute: (record, reason) =>
      setState((s) => ({
        ...openDispute(s, record.id, reason),
        notice: `Dispute sent to ${institutions[record.institutionId].name}.`,
      })),
    resolveDispute: (record, outcome, note) =>
      setState((s) => ({
        ...resolveDispute(s, record.id, outcome, note),
        notice:
          outcome === "corrected"
            ? "Record corrected. The MSME's record and score are updated."
            : "Record kept. The MSME can read your note.",
      })),
    addDocument: (name) =>
      setState((s) => ({ ...s, documents: [{ name, added: AS_OF }, ...s.documents], notice: `${name} added.` })),
    clearNotice: () => setState((s) => ({ ...s, notice: "" })),
  };

  return <DemoContext value={{ ...state, ...actions }}>{children}</DemoContext>;
}

export const useDemo = () => useContext(DemoContext);

export function useMyBusiness() {
  const { msmes, records } = useDemo();
  return {
    msme: msmes.find((m) => m.id === DEMO_MSME),
    records: records.filter((r) => r.msmeId === DEMO_MSME),
  };
}
