// Fictional DTI and CIC records for the sample accounts, and fictional totals for the regulator view.
// CreditReady is not connected to DTI, CIC or CRDPh. Registered accounts never read this file.

// DTI business name registrations, by sample MSME id.
export const dti = {
  "dela-cruz": {
    name: "Dela Cruz General Merchandise",
    number: "BN-SAMPLE-0001",
    scope: "City",
    registered: "2023-08-02",
    validUntil: "2028-08-02",
    status: "Active",
  },
  santos: {
    name: "Santos Bakery",
    number: "BN-SAMPLE-0002",
    scope: "Regional",
    registered: "2022-05-10",
    validUntil: "2027-05-10",
    status: "Active",
  },
  rosa: {
    name: "Aling Rosa's Carinderia",
    number: "BN-SAMPLE-0003",
    scope: "Barangay",
    registered: "2021-03-15",
    validUntil: "2026-03-15",
    status: "Expired",
  },
};

// CIC credit accounts and inquiries, by sample MSME id. Accounts with lenders already in CreditReady are left out, so nothing repeats.
// payments is the last 12 months, oldest first: "ok" paid on time, "late" paid late, "missed" not paid, "none" no payment due.
export const cic = {
  "dela-cruz": {
    accounts: [
      {
        id: "cic-dc-1",
        lender: "Lakbay Credit Cooperative",
        type: "Term loan",
        opened: "2025-02-10",
        balance: 18000,
        status: "Current",
        payments: ["ok", "ok", "ok", "late", "ok", "ok", "ok", "ok", "ok", "ok", "ok", "ok"],
      },
      {
        id: "cic-dc-2",
        lender: "Sampaguita Financing",
        type: "Credit line",
        opened: "2024-06-03",
        balance: 0,
        status: "Closed",
        payments: ["ok", "ok", "ok", "ok", "none", "none", "none", "none", "none", "none", "none", "none"],
      },
    ],
    inquiries: [{ id: "inq-dc-1", lender: "Sampaguita Financing", date: "2026-10-14" }],
  },
  santos: {
    accounts: [
      {
        id: "cic-sa-1",
        lender: "Lakbay Credit Cooperative",
        type: "Term loan",
        opened: "2025-09-18",
        balance: 26500,
        status: "Past due",
        payments: ["none", "none", "none", "ok", "ok", "late", "ok", "missed", "late", "ok", "missed", "late"],
      },
    ],
    inquiries: [{ id: "inq-sa-1", lender: "Dalisay Rural Bank", date: "2026-06-02" }],
  },
  rosa: { accounts: [], inquiries: [] },
};

// Sample businesses that have DTI records, so a report can be shown for them.
export const hasExternalRecords = (msmeId) => msmeId in dti;

// Fictional totals for about 1,200 MSMEs. No business, registration number or single record is in here.
export const MIN_GROUP = 10;

export const regulator = {
  asOf: "2026-11-30",
  msmes: 1240,
  institutions: 18,
  scoreSpread: [
    { grade: "A", label: "Strong", count: 210 },
    { grade: "B", label: "Good", count: 460 },
    { grade: "C", label: "Fair", count: 390 },
    { grade: "D", label: "Building", count: 180 },
  ],
  byIndustry: [
    { name: "Retail", msmes: 420, average: 68, pastDue: 9 },
    { name: "Food and beverage", msmes: 310, average: 63, pastDue: 12 },
    { name: "Services", msmes: 240, average: 71, pastDue: 7 },
    { name: "Manufacturing", msmes: 140, average: 66, pastDue: 10 },
    { name: "Agriculture", msmes: 95, average: 59, pastDue: 15 },
    { name: "Transport", msmes: 27, average: 64, pastDue: 11 },
    { name: "Education", msmes: 8, average: 70, pastDue: 6 },
  ],
  bySize: [
    { name: "Micro", msmes: 790, average: 62, pastDue: 13 },
    { name: "Small", msmes: 380, average: 69, pastDue: 8 },
    { name: "Medium", msmes: 70, average: 74, pastDue: 5 },
  ],
  lending: [
    { month: "2026-06", loans: 96, amount: 5400000 },
    { month: "2026-07", loans: 104, amount: 5900000 },
    { month: "2026-08", loans: 118, amount: 6600000 },
    { month: "2026-09", loans: 112, amount: 6200000 },
    { month: "2026-10", loans: 131, amount: 7300000 },
    { month: "2026-11", loans: 139, amount: 7800000 },
  ],
  disputes: { open: 37, resolved: 142, averageDays: 6 },
};

// A group smaller than MIN_GROUP could point to a single business, so its figures are left out.
export const groupFigures = (group) => (group.msmes < MIN_GROUP ? { ...group, average: null, pastDue: null } : group);
