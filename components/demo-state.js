"use client";

import { createContext, useContext, useState } from "react";
import { openDispute, resolveDispute, reviewSubmission } from "@/lib/records";
import { AS_OF, initialState, institutions, scenarios } from "@/lib/sample-data";

const DemoContext = createContext(null);

// shortcut: changes live in this tab and reset on reload, replace with the database when real accounts are added
export function DemoProvider({ children }) {
  const [state, setState] = useState(initialState);

  const actions = {
    // Picks which pair of sample accounts the sample pages show.
    setScenario: (scenario) => setState((s) => ({ ...s, scenario })),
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
    reviewSubmission: (id, outcome, reason) =>
      setState((s) => ({
        ...reviewSubmission(s, id, outcome, reason, AS_OF),
        notice: outcome === "verified" ? "Records marked as verified." : "Records marked as unable to verify. The MSME can read your reason.",
      })),
    // The user reports what happens with CIC. CreditReady doesn't send or track these disputes.
    markCicDispute: (id, status) => setState((s) => ({ ...s, cicDisputes: { ...s.cicDisputes, [id]: status } })),
    addDocument: (name) =>
      setState((s) => ({
        ...s,
        documents: [{ msmeId: scenarios[s.scenario].msmeId, name, added: AS_OF }, ...s.documents],
        notice: `${name} added.`,
      })),
    clearNotice: () => setState((s) => ({ ...s, notice: "" })),
  };

  return <DemoContext value={{ ...state, ...actions, me: scenarios[state.scenario] }}>{children}</DemoContext>;
}

export const useDemo = () => useContext(DemoContext);

// The sample MSME for the chosen pair of accounts.
export function useMyBusiness() {
  const { msmes, records, me } = useDemo();
  return {
    msme: msmes.find((m) => m.id === me.msmeId),
    records: records.filter((r) => r.msmeId === me.msmeId),
  };
}
