// Fictional sample data. Institution names are real, but every record here is made up.

export const AS_OF = "2026-11-30";
export const DEMO_MSME = "dela-cruz";
export const DEMO_INSTITUTION = "juanhand";
export const CASH_MSME = "rosa";
export const CASH_INSTITUTION = "dalisay";

// The sample accounts come in two pairs. Each has an MSME, the institution it works with, and the names shown in the menu.
export const scenarios = {
  dispute: {
    msmeId: DEMO_MSME,
    institutionId: DEMO_INSTITUTION,
    msmeUser: { name: "Juan Dela Cruz", detail: "juan.dc@example.com" },
    institutionUser: { name: "JuanHand", detail: "Digital lender" },
  },
  cash: {
    msmeId: CASH_MSME,
    institutionId: CASH_INSTITUTION,
    msmeUser: { name: "Rosa Macaraeg", detail: "rosa.m@example.com" },
    institutionUser: { name: "Dalisay Rural Bank", detail: "Rural bank" },
  },
};
export const DEFAULT_SCENARIO = "dispute";

// Colors only tell the initials badges apart. They are not company logos.
export const institutions = {
  bdo: { name: "BDO", type: "Bank", initials: "BD", color: "#101D35" },
  gcash: { name: "GCash", type: "E-wallet", initials: "GC", color: "#5A64BF" },
  maya: { name: "Maya", type: "E-wallet", initials: "MY", color: "#2F6F73" },
  juanhand: { name: "JuanHand", type: "Digital lender", initials: "JH", color: "#6B4A86" },
  cimb: { name: "CIMB", type: "Bank", initials: "CI", color: "#7A5A1E" },
  dalisay: { name: "Dalisay Rural Bank", type: "Rural bank", initials: "DR", color: "#2F5D50" },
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
  // Only one month of records, so there is no score yet.
  { id: "rosa", name: "Aling Rosa's Carinderia", owner: "Rosa Macaraeg", email: "rosa.m@example.com", score: null },
];

// Each consent lasts 18 months from the day the MSME approved it, so none can end later than 18 months after AS_OF.
export const consents = [
  { msmeId: "dela-cruz", institutionId: "bdo", expires: "2028-03-12" },
  { msmeId: "dela-cruz", institutionId: "gcash", expires: "2028-01-20" },
  { msmeId: "dela-cruz", institutionId: "maya", expires: "2027-01-15" },
  { msmeId: "dela-cruz", institutionId: "juanhand", expires: "2028-02-18" },
  { msmeId: "dela-cruz", institutionId: "cimb", expires: "2028-02-03" },
  { msmeId: "santos", institutionId: "juanhand", expires: "2028-05-09" },
  { msmeId: "reyes", institutionId: "juanhand", expires: "2027-11-22" },
  { msmeId: "bautista", institutionId: "juanhand", expires: "2027-01-08" },
  { msmeId: "villanueva", institutionId: "juanhand", expires: "2028-02-27" },
  { msmeId: "mendoza", institutionId: "juanhand", expires: "2026-11-12" },
  { msmeId: "rosa", institutionId: "dalisay", expires: "2028-04-05" },
  { msmeId: "santos", institutionId: "dalisay", expires: "2027-12-10" },
];

export const loans = [
  { id: "jh-loan", msmeId: "dela-cruz", institutionId: "juanhand", purpose: "Holiday stock", principal: 30000, released: "2026-08-20" },
  { id: "ci-loan", msmeId: "dela-cruz", institutionId: "cimb", purpose: "Store shelving and freezer", principal: 54000, released: "2026-08-05" },
  { id: "da-rosa", msmeId: "rosa", institutionId: "dalisay", purpose: "Cooking equipment", principal: 15000, released: "2026-10-26" },
  { id: "da-santos", msmeId: "santos", institutionId: "dalisay", purpose: "Second oven", principal: 40000, released: "2026-06-15" },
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

// A month of cash sales and costs from the MSME's sales book and receipts. The bank is still checking them.
const cashRecord = (key, date, description, kind, category, amount) => ({
  id: `rosa-${key}`,
  msmeId: CASH_MSME,
  date,
  description,
  kind,
  category,
  amount,
  institutionId: null,
  verification: "Being verified",
  verifier: CASH_INSTITUTION,
  submissionId: "rosa-2026-10",
});

const cashRecords = [
  cashRecord("sales-1", "2026-10-07", "Cash sales, week 1", "income", "Sales", 10850),
  cashRecord("sales-2", "2026-10-14", "Cash sales, week 2", "income", "Sales", 11420),
  cashRecord("sales-3", "2026-10-21", "Cash sales, week 3", "income", "Sales", 9980),
  cashRecord("sales-4", "2026-10-28", "Cash sales, week 4", "income", "Sales", 12300),
  cashRecord("stall", "2026-10-01", "Market stall fee", "expense", "Rent", 3500),
  cashRecord("food-1", "2026-10-05", "Rice, meat and vegetables", "expense", "Stock", 14200),
  cashRecord("gas", "2026-10-12", "Gas tank", "expense", "Utilities", 2800),
  cashRecord("food-2", "2026-10-19", "Market supplies", "expense", "Stock", 11600),
  cashRecord("helper", "2026-10-31", "Helper's wages", "expense", "Salaries", 5000),
];

// The rural bank's two borrowers. Rosa's first installment is not due yet.
const ruralBankInstallments = [
  installment("santos", "dalisay", "2026-10-15", 3800, "Paid", "Verified", { loanId: "da-santos" }),
  installment("santos", "dalisay", "2026-11-15", 3800, "Paid", "Verified", { loanId: "da-santos" }),
  installment("santos", "dalisay", "2026-12-15", 3800, "Upcoming", "Institution-reported", { loanId: "da-santos" }),
  installment("santos", "dalisay", "2027-01-15", 3800, "Upcoming", "Institution-reported", { loanId: "da-santos" }),
  installment("rosa", "dalisay", "2026-12-26", 1400, "Upcoming", "Institution-reported", { loanId: "da-rosa" }),
  installment("rosa", "dalisay", "2027-01-26", 1400, "Upcoming", "Institution-reported", { loanId: "da-rosa" }),
  installment("rosa", "dalisay", "2027-02-26", 1400, "Upcoming", "Institution-reported", { loanId: "da-rosa" }),
];

export const activities = {
  [DEMO_MSME]: [
    { date: "2026-11-27", title: "CIMB viewed your profile", detail: "Profile view" },
    { date: "2026-11-24", title: "Supplier receipt added", detail: "Documents" },
    { date: "2026-11-21", title: "JuanHand viewed your profile", detail: "Profile view" },
    { date: "2026-11-15", title: "JuanHand reported a missed payment", detail: "Loan installment" },
  ],
  [CASH_MSME]: [
    { date: "2026-11-02", title: "Sales book and receipts submitted", detail: "Dalisay Rural Bank is verifying them" },
    { date: "2026-10-26", title: "Dalisay Rural Bank released a loan", detail: "Loan" },
  ],
};

export const initialState = {
  msmes,
  records: [...businessRecords, ...loanReceipts, ...demoInstallments, ...otherInstallments, ...cashRecords, ...ruralBankInstallments].sort((a, b) =>
    b.date.localeCompare(a.date),
  ),
  documents: [
    { msmeId: DEMO_MSME, name: "supplier-receipt-november.pdf", added: "2026-11-24" },
    { msmeId: DEMO_MSME, name: "dti-registration.pdf", added: "2026-08-02" },
    { msmeId: CASH_MSME, name: "october-sales-book-and-receipts.pdf", added: "2026-11-02" },
  ],
  // A submission is one month of an MSME's own records that an institution checks together.
  submissions: [
    {
      id: "rosa-2026-10",
      msmeId: CASH_MSME,
      verifier: CASH_INSTITUTION,
      file: "october-sales-book-and-receipts.pdf",
      period: "2026-10",
      submitted: "2026-11-02",
      status: "Being verified",
      reason: "",
    },
  ],
  // CIC accounts the user has marked, by account id: "disputed" or "resolved". CIC decides these, not CreditReady.
  cicDisputes: {},
  scenario: DEFAULT_SCENARIO,
  notice: "",
};
