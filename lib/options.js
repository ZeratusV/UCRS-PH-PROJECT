// Choices from PLAN.md. The forms, server checks and pages all use these lists.

export const idTypes = {
  dti: "DTI registration number",
  business_permit: "Local business permit number",
};

export const industries = {
  retail: "Retail and sari-sari stores",
  food: "Food and drinks",
  services: "Services",
  manufacturing: "Manufacturing",
  agriculture: "Agriculture and fishing",
  transport: "Transport",
  other: "Other",
};

export const sizes = { micro: "Micro", small: "Small", medium: "Medium" };

export const institutionTypes = {
  fintech_ewallet: "Fintech or e-wallet",
  digital_lender: "Digital lender",
  bank: "Bank",
  gocc: "GOCC",
  other: "Other",
};

export const consentLabels = {
  requested: "Waiting for approval",
  granted: "Active",
  declined: "Declined",
  revoked: "Cancelled",
  expired: "Expired",
};

export const verificationLabels = {
  verified: "Verified",
  institution_reported: "Institution-reported",
  self_reported: "Self-reported",
  disputed: "Disputed",
};

export const paymentLabels = {
  pending: "No payment recorded",
  paid_on_time: "Paid on time",
  paid_late: "Paid late",
  missed: "Missed",
};

export const disputeLabels = {
  open: "Open",
  corrected: "Corrected",
  kept: "Kept",
  closed: "Closed",
};

export const recordTypes = {
  sales: { label: "Sales", kind: "income" },
  other_income: { label: "Other income", kind: "income" },
  inventory: { label: "Stock or inventory", kind: "expense" },
  rent: { label: "Rent", kind: "expense" },
  utilities: { label: "Utilities", kind: "expense" },
  salaries: { label: "Salaries", kind: "expense" },
  other_expense: { label: "Other expense", kind: "expense" },
};
