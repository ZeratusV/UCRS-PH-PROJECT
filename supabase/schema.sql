-- CreditReady (formerly PH-UCRS) database tables for Supabase. Names follow PLAN.md.
--
-- The site runs this file the first time it uses an empty database.
-- You can also paste all of it into Supabase's SQL Editor and choose Run.
-- It's safe to run again, because it never deletes or changes saved data.
-- It only adds what's missing. To change a table that already exists, write a separate ALTER TABLE command.
--
-- Supabase's web API can open tables in "public", so these are in a private schema that the API doesn't show.
-- Don't add ph_ucrs to "Exposed schemas" in Supabase.
-- Row-level security with no rules is a second lock. The site still works because it owns the tables.

-- Stops two servers from creating the tables at the same time.
SELECT pg_advisory_xact_lock(72031130);

CREATE SCHEMA IF NOT EXISTS ph_ucrs;
REVOKE ALL ON SCHEMA ph_ucrs FROM PUBLIC;

-- Accounts

CREATE TABLE IF NOT EXISTS ph_ucrs.users (
  id text PRIMARY KEY,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('institution', 'msme', 'admin', 'regulator')),
  privacy_accepted_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ph_ucrs.institutions (
  user_id text PRIMARY KEY REFERENCES ph_ucrs.users ON DELETE CASCADE,
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('fintech_ewallet', 'digital_lender', 'bank', 'gocc', 'other')),
  registration_no text NOT NULL
);

CREATE TABLE IF NOT EXISTS ph_ucrs.msmes (
  user_id text PRIMARY KEY REFERENCES ph_ucrs.users ON DELETE CASCADE,
  business_name text NOT NULL,
  owner_name text NOT NULL,
  industry text NOT NULL,
  id_type text NOT NULL CHECK (id_type IN ('dti', 'business_permit')),
  id_number text NOT NULL UNIQUE,
  size text NOT NULL CHECK (size IN ('micro', 'small', 'medium')),
  years_operating integer NOT NULL
);

CREATE TABLE IF NOT EXISTS ph_ucrs.sessions (
  token_hash text PRIMARY KEY,
  user_id text NOT NULL REFERENCES ph_ucrs.users ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS ph_ucrs.attempts (
  attempt_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Consent. There is one row for each MSME and institution. A new request replaces one that has ended.

CREATE TABLE IF NOT EXISTS ph_ucrs.consents (
  msme_id text NOT NULL REFERENCES ph_ucrs.msmes ON DELETE CASCADE,
  institution_id text NOT NULL REFERENCES ph_ucrs.institutions ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('requested', 'granted', 'declined', 'revoked')),
  requested_at timestamptz NOT NULL DEFAULT now(),
  granted_at timestamptz,
  expires_at timestamptz,
  revoked_at timestamptz,
  PRIMARY KEY (msme_id, institution_id)
);

-- Keeps the institution's name, so the MSME still sees who looked after that account is deleted.
CREATE TABLE IF NOT EXISTS ph_ucrs.profile_views (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  msme_id text NOT NULL REFERENCES ph_ucrs.msmes ON DELETE CASCADE,
  institution_name text NOT NULL,
  viewed_at timestamptz NOT NULL DEFAULT now()
);

-- Financial records. "source" says who added each one. matched_id links the MSME's copy to the institution's
-- record, so the pair counts once. Records and their institution's name stay if the institution deletes its account.

CREATE TABLE IF NOT EXISTS ph_ucrs.loans (
  id text PRIMARY KEY,
  msme_id text NOT NULL REFERENCES ph_ucrs.msmes ON DELETE CASCADE,
  institution_id text REFERENCES ph_ucrs.institutions ON DELETE SET NULL,
  lender_name text NOT NULL,
  source text NOT NULL CHECK (source IN ('institution', 'self')),
  reference_no text NOT NULL,
  principal numeric(12, 2) NOT NULL CHECK (principal > 0),
  purpose text NOT NULL,
  date_released date NOT NULL,
  verification text NOT NULL
    CHECK (verification IN ('verified', 'institution_reported', 'self_reported', 'disputed')),
  matched_id text UNIQUE REFERENCES ph_ucrs.loans ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- One row for each installment. Paid details are from whoever added the loan.
-- Claimed details are what the MSME says it paid on an institution's loan.
CREATE TABLE IF NOT EXISTS ph_ucrs.repayments (
  id text PRIMARY KEY,
  loan_id text NOT NULL REFERENCES ph_ucrs.loans ON DELETE CASCADE,
  due_date date NOT NULL,
  amount_due numeric(12, 2) NOT NULL CHECK (amount_due > 0),
  payment_status text NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'paid_on_time', 'paid_late', 'missed')),
  paid_on date,
  amount_paid numeric(12, 2),
  claimed_paid_on date,
  claimed_amount numeric(12, 2),
  verification text NOT NULL
    CHECK (verification IN ('verified', 'institution_reported', 'self_reported', 'disputed')),
  UNIQUE (loan_id, due_date)
);

CREATE TABLE IF NOT EXISTS ph_ucrs.transactions (
  id text PRIMARY KEY,
  msme_id text NOT NULL REFERENCES ph_ucrs.msmes ON DELETE CASCADE,
  institution_id text REFERENCES ph_ucrs.institutions ON DELETE SET NULL,
  institution_name text NOT NULL,
  source text NOT NULL CHECK (source IN ('institution', 'self')),
  transaction_date date NOT NULL,
  type text NOT NULL
    CHECK (type IN ('sales', 'other_income', 'inventory', 'rent', 'utilities', 'salaries', 'other_expense')),
  amount numeric(12, 2) NOT NULL CHECK (amount > 0),
  note text NOT NULL,
  reference_no text NOT NULL,
  loan_id text REFERENCES ph_ucrs.loans ON DELETE SET NULL,
  verification text NOT NULL
    CHECK (verification IN ('verified', 'institution_reported', 'self_reported', 'disputed')),
  matched_id text UNIQUE REFERENCES ph_ucrs.transactions ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Disputes and correction history

CREATE TABLE IF NOT EXISTS ph_ucrs.disputes (
  id text PRIMARY KEY,
  record_type text NOT NULL CHECK (record_type IN ('loan', 'repayment', 'transaction')),
  record_id text NOT NULL,
  msme_id text NOT NULL REFERENCES ph_ucrs.msmes ON DELETE CASCADE,
  institution_id text REFERENCES ph_ucrs.institutions ON DELETE SET NULL,
  institution_name text NOT NULL,
  opened_by text NOT NULL CHECK (opened_by IN ('msme', 'system')),
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'corrected', 'kept', 'closed')),
  resolution_note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

-- institution_id is set only for changes to that institution's own records, so it can't see other changes.
CREATE TABLE IF NOT EXISTS ph_ucrs.record_changes (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  msme_id text NOT NULL REFERENCES ph_ucrs.msmes ON DELETE CASCADE,
  institution_id text REFERENCES ph_ucrs.institutions ON DELETE SET NULL,
  record_type text NOT NULL CHECK (record_type IN ('loan', 'repayment', 'transaction')),
  record_id text NOT NULL,
  field text NOT NULL,
  old_value text,
  new_value text,
  changed_by text NOT NULL,
  dispute_id text REFERENCES ph_ucrs.disputes ON DELETE SET NULL,
  changed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE ph_ucrs.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE ph_ucrs.institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ph_ucrs.msmes ENABLE ROW LEVEL SECURITY;
ALTER TABLE ph_ucrs.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ph_ucrs.attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ph_ucrs.consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE ph_ucrs.profile_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE ph_ucrs.loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE ph_ucrs.repayments ENABLE ROW LEVEL SECURITY;
ALTER TABLE ph_ucrs.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ph_ucrs.disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE ph_ucrs.record_changes ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS sessions_user ON ph_ucrs.sessions (user_id);
CREATE INDEX IF NOT EXISTS attempts_key ON ph_ucrs.attempts (attempt_key, created_at);
CREATE INDEX IF NOT EXISTS attempts_created ON ph_ucrs.attempts (created_at);
CREATE INDEX IF NOT EXISTS consents_institution ON ph_ucrs.consents (institution_id);
CREATE INDEX IF NOT EXISTS profile_views_msme ON ph_ucrs.profile_views (msme_id, id);
CREATE INDEX IF NOT EXISTS loans_msme ON ph_ucrs.loans (msme_id);
CREATE INDEX IF NOT EXISTS loans_institution ON ph_ucrs.loans (institution_id);
CREATE INDEX IF NOT EXISTS transactions_msme ON ph_ucrs.transactions (msme_id, transaction_date);
CREATE INDEX IF NOT EXISTS transactions_institution ON ph_ucrs.transactions (institution_id);
CREATE INDEX IF NOT EXISTS transactions_loan ON ph_ucrs.transactions (loan_id);
CREATE INDEX IF NOT EXISTS disputes_msme ON ph_ucrs.disputes (msme_id);
CREATE INDEX IF NOT EXISTS disputes_institution ON ph_ucrs.disputes (institution_id);
CREATE INDEX IF NOT EXISTS record_changes_msme ON ph_ucrs.record_changes (msme_id);
CREATE INDEX IF NOT EXISTS record_changes_institution ON ph_ucrs.record_changes (institution_id);
CREATE INDEX IF NOT EXISTS record_changes_dispute ON ph_ucrs.record_changes (dispute_id);

-- A reference number can be used once by each side for the same MSME and institution.
CREATE UNIQUE INDEX IF NOT EXISTS loans_reference
  ON ph_ucrs.loans (msme_id, institution_id, source, reference_no) WHERE reference_no <> '';
CREATE UNIQUE INDEX IF NOT EXISTS transactions_reference
  ON ph_ucrs.transactions (msme_id, institution_id, source, reference_no) WHERE reference_no <> '';

-- Each record can have only one open dispute.
CREATE UNIQUE INDEX IF NOT EXISTS disputes_one_open
  ON ph_ucrs.disputes (record_type, record_id) WHERE status = 'open';

-- Added with information sharing. Sites that already have these tables get the new columns the next time the site
-- starts, or you can paste this block into Supabase's SQL Editor. It only adds columns, so it's safe to run again.
-- msmes.disclosure is what an MSME agrees to share. Debt repayment is always in it.
-- consents.shared is copied from it when the MSME approves a request, and only ever gets smaller after that.
-- Institutions with active consent see only what shared lists. Existing rows start with debt repayment only.
ALTER TABLE ph_ucrs.msmes
  ADD COLUMN IF NOT EXISTS disclosure text[] NOT NULL DEFAULT '{repayments}'
  CHECK (disclosure <@ ARRAY['income', 'expenses', 'loans', 'repayments'] AND 'repayments' = ANY (disclosure));
ALTER TABLE ph_ucrs.consents
  ADD COLUMN IF NOT EXISTS shared text[] NOT NULL DEFAULT '{repayments}'
  CHECK (shared <@ ARRAY['income', 'expenses', 'loans', 'repayments'] AND 'repayments' = ANY (shared));
