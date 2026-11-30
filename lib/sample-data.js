// Fictional sample data. Institution names are real, but every record here is made up.

export const AS_OF = "2026-11-30";
export const DEMO_MSME = "dela-cruz";
export const DEMO_INSTITUTION = "juanhand";

// Colors only tell the initials badges apart. They are not company logos.
export const institutions = {
  bdo: { name: "BDO", type: "Bank", initials: "BD", color: "#101D35" },
  gcash: { name: "GCash", type: "E-wallet", initials: "GC", color: "#5A64BF" },
  maya: { name: "Maya", type: "E-wallet", initials: "MY", color: "#2F6F73" },
  juanhand: { name: "JuanHand", type: "Digital lender", initials: "JH", color: "#6B4A86" },
  cimb: { name: "CIMB", type: "Bank", initials: "CI", color: "#7A5A1E" },
};

const msmes = [
  {
    id: "dela-cruz",
    name: "Dela Cruz General Merchandise",
    owner: "Juan Dela Cruz",
    email: "juan.dc@example.com",
    score: { value: 76, grade: "B", label: "Good" },
  },
  { id: "santos", name: "Santos Bakery", score: { value: 64, grade: "C", label: "Fair" } },
  { id: "reyes", name: "Reyes Auto Repair", score: { value: 84, grade: "A", label: "Strong" } },
  { id: "bautista", name: "Bautista Sari-sari Store", score: { value: 58, grade: "C", label: "Fair" } },
  { id: "villanueva", name: "Villanueva Tailoring", score: { value: 44, grade: "D", label: "Building" } },
  { id: "mendoza", name: "Mendoza Food Cart", score: { value: 68, grade: "B", label: "Good" } },
];

// Each consent lasts two years from the day the MSME approved it.
export const consents = [
  { msmeId: "dela-cruz", institutionId: "bdo", expires: "2028-03-12" },
  { msmeId: "dela-cruz", institutionId: "gcash", expires: "2028-01-20" },
  { msmeId: "dela-cruz", institutionId: "maya", expires: "2027-01-15" },
  { msmeId: "dela-cruz", institutionId: "juanhand", expires: "2028-08-18" },
  { msmeId: "dela-cruz", institutionId: "cimb", expires: "2028-08-03" },
  { msmeId: "santos", institutionId: "juanhand", expires: "2028-05-09" },
  { msmeId: "reyes", institutionId: "juanhand", expires: "2027-11-22" },
  { msmeId: "bautista", institutionId: "juanhand", expires: "2027-01-08" },
  { msmeId: "villanueva", institutionId: "juanhand", expires: "2028-02-27" },
  { msmeId: "mendoza", institutionId: "juanhand", expires: "2026-11-12" },
];

export const loans = [
  { id: "jh-loan", msmeId: "dela-cruz", institutionId: "juanhand", purpose: "Holiday stock", principal: 30000, released: "2026-08-20" },
  { id: "ci-loan", msmeId: "dela-cruz", institutionId: "cimb", purpose: "Store shelving and freezer", principal: 54000, released: "2026-08-05" },
];

// Month, then sales through GCash, BDO and Maya, then stock, rent and utilities.
const monthlyRows = [
  ["2026-06", 58000, 52000, 28000, 18500, 12000, 4200],
  ["2026-07", 61000, 54000, 30000, 20000, 12000, 4400],
  ["2026-08", 60000, 51000, 31000, 22300, 12000, 4500],
  ["2026-09", 66000, 57000, 35000, 20700, 12000, 4300],
  ["2026-10", 72000, 61300, 38000, 23360, 12000, 4400],
  ["2026-11", 78000, 65000, 42000, 25250, 12000, 4500],
];

const businessRecords = monthlyRows.flatMap(([month, gcash, bdo, maya, stock, rent, utilities]) => {
  const row = (key, day, description, kind, category, amount, institutionId, verification) => ({
    id: `${month}-${key}`,
    msmeId: DEMO_MSME,
    date: `${month}-${day}`,
    description,
    kind,
    category,
    amount,
    institutionId,
    verification,
  });
  const recent = month === "2026-11" ? "Institution-reported" : "Verified";
  return [
    row("gcash", "28", "Customer payments", "income", "Sales", gcash, "gcash", recent),
    row("bdo", "25", "Transfers from customers", "income", "Sales", bdo, "bdo", "Verified"),
    row("maya", "22", "QR payments", "income", "Sales", maya, "maya", recent),
    row("stock", "18", "Payment to supplier", "expense", "Stock", stock, "bdo", "Verified"),
    row("rent", "03", "Store rent", "expense", "Rent", rent, null, "Self-reported"),
    row("utilities", "10", "Electricity and water", "expense", "Utilities", utilities, null, "Self-reported"),
  ];
});

const loanReceipts = loans.map((loan) => ({
  id: `${loan.id}-release`,
  msmeId: loan.msmeId,
  date: loan.released,
  description: "Loan released",
  kind: "loan",
  category: "Business loan",
  amount: loan.principal,
  institutionId: loan.institutionId,
  loanId: loan.id,
  verification: "Verified",
}));

const installment = (msmeId, institutionId, date, amount, payment, verification, extra) => ({
  id: `${msmeId}-${institutionId}-${date}`,
  msmeId,
  institutionId,
  date,
  amount,
  payment,
  verification,
  description: "Loan installment",
  kind: "repayment",
  category: "Loan repayment",
  ...extra,
});

const demoInstallments = [
  ["2026-09", "Paid", "Paid"],
  ["2026-10", "Paid", "Paid"],
  ["2026-11", "Missed", "Paid"],
  ["2026-12", "Upcoming", "Upcoming"],
  ["2027-01", "Upcoming", "Upcoming"],
  ["2027-02", "Upcoming", "Upcoming"],
].flatMap(([month, juanhand, cimb]) => {
  const verification = (payment) => (payment === "Paid" ? "Verified" : "Institution-reported");
  return [
    installment(DEMO_MSME, "juanhand", `${month}-15`, 5000, juanhand, verification(juanhand), {
      loanId: "jh-loan",
      scoreAfterCorrection: { value: 82, grade: "A", label: "Strong" },
    }),
    installment(DEMO_MSME, "cimb", `${month}-05`, 9000, cimb, verification(cimb), { loanId: "ci-loan" }),
  ];
});

const otherInstallments = [
  installment("santos", "juanhand", "2026-10-28", 4000, "Missed", "Disputed", {
    dispute: { reason: "I paid this on October 27 at a payment center. I still have the receipt.", status: "open" },
    scoreAfterCorrection: { value: 71, grade: "B", label: "Good" },
  }),
  installment("santos", "juanhand", "2026-11-28", 4000, "Paid", "Verified"),
  installment("reyes", "juanhand", "2026-11-20", 6500, "Paid", "Verified"),
  installment("reyes", "juanhand", "2026-12-20", 6500, "Upcoming", "Institution-reported"),
  installment("bautista", "juanhand", "2026-11-12", 2500, "Paid", "Institution-reported"),
  installment("villanueva", "juanhand", "2026-10-10", 3000, "Missed", "Institution-reported"),
];

export const activities = [
  { date: "2026-11-27", title: "CIMB viewed your profile", detail: "Profile view" },
  { date: "2026-11-24", title: "Supplier receipt added", detail: "Documents" },
  { date: "2026-11-21", title: "JuanHand viewed your profile", detail: "Profile view" },
  { date: "2026-11-15", title: "JuanHand reported a missed payment", detail: "Loan installment" },
];

export const initialState = {
  msmes,
  records: [...businessRecords, ...loanReceipts, ...demoInstallments, ...otherInstallments].sort((a, b) =>
    b.date.localeCompare(a.date),
  ),
  documents: [
    { name: "supplier-receipt-november.pdf", added: "2026-11-24" },
    { name: "dti-registration.pdf", added: "2026-08-02" },
  ],
  notice: "",
};
