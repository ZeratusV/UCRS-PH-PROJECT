# CreditReady

CreditReady helps Philippine MSMEs understand their credit standing, review the factors that affect their creditworthiness, and find ways to become more ready for financing. It is a student prototype by **Czarina Castor and group**.

CreditReady was first built as **PH-UCRS (Philippine Universal Credit Record System)**. The group renamed it in December 2026 after feedback from their professors. Older project documents still use the old name.

**Website:** https://ucrs-ph.vercel.app

> [!IMPORTANT]
> This is a student project, not a real credit service or a government website. It is not affiliated with any institution shown. Sample accounts use real institution names, but their businesses, people, records, scores and disputes are fictional. Anyone can register as an institution, and institutions are **not verified**. Read the [privacy notice](https://ucrs-ph.vercel.app/privacy) before registering.

## The problem

Micro, small and medium enterprises (MSMEs) in the Philippines often struggle to get loans. Many have limited collateral, short credit histories, informal financial records and uncertain cash flow. This makes it hard for lenders to judge whether a business can repay. The gap between what a business knows and what a lender can see is called **information asymmetry**.

The group's concept paper notes that the Magna Carta for MSMEs requires banks to set aside at least 8% of their loan portfolio for micro and small enterprises and 2% for medium enterprises. It says incomplete records lead lenders to limit loans to new applicants and raise interest rates for existing borrowers.

## The idea

1. **Understand your credit standing.** MSMEs see their Financial Reliability Score and the records behind it.
2. **Find areas to improve.** The score breakdown shows which factors raised or lowered the score, with suggestions on what to work on.
3. **Prepare for financing.** Business owners can correct wrong records and see their financial position before they approach a lender.

Banks, e-wallets and lenders can add records only for businesses that gave consent. CreditReady is not a lender, a credit bureau or a government registry, and it doesn't approve loans or issue official credit reports.

Each consent lasts 18 months. Records are labeled **Self-reported**, **Institution-reported**, **Disputed** or **Verified**.

## How it relates to existing programs

This table summarizes the group's concept paper.

| Program | Gap described in the paper | What CreditReady could add |
| --- | --- | --- |
| Credit Information Corporation (CIC) | Focuses on credit and borrowing records, so businesses with little borrowing history may have limited information | Business transactions, income and expenses, shared with permission |
| BSP Credit Risk Database (CRDPh) | Uses anonymized data, so it doesn't show an individual borrower's history | Individual MSME profiles with cash flow information |
| BSP Open Finance Framework (Circular No. 1122) | Sets rules for sharing data, but isn't an MSME credit scoring system | One place to organize shared data and create reports for lenders |
| Credit Surety Fund (CSF) | Mainly helps with collateral, not scattered financial information | More financial information for lenders to consider |

## What you can do on the site

**With your own MSME account**

- Register with a DTI registration number or local business permit number
- Add income, expenses, loans and loan payments, and see monthly cash flow
- Delete your own records if they haven't been matched
- Match your records with those from connected institutions
- Confirm or dispute records from institutions, then follow decisions and change history
- See your full profile, score, score breakdown and ways to improve. Businesses without loans can also get a score
- Choose what you share with institutions: income, expenses, loan receipts and debt repayment. Debt repayment is always shared, and you can change your choices in Settings
- Approve or decline institutions' access requests. Approval lasts 18 months and can be cancelled at any time
- See which institutions viewed your profile
- Delete your account and its data, which is separate from cancelling one institution's access

**With your own institution account**

- Register as a fintech or e-wallet, digital lender, bank, GOCC or other institution
- Request access using an MSME's registration or permit number
- Submit transactions, loans and installment results only while consent is active
- Correct disputed records, or keep them and explain why
- View an MSME's full profile only while its consent is active. This includes its score, cash flow, debts, and repayment history across lenders
- Print a credit report or save it as a PDF
- Delete your account. Records you submitted stay with each business under your institution's name

**With the sample MSME account**

- See a sample score, cash flow, debts and recent activity
- Search and filter transactions
- See records and consent end dates for each connected institution
- Dispute a missed payment and read the institution's decision
- Keep a list of document names (files are not uploaded)
- See a **Profile** page with a simulated DTI registration and simulated CIC credit accounts, and mark a CIC account as disputed or resolved by CIC
- With the cash-based MSME (Aling Rosa's Carinderia): see one month of self-reported cash records marked **Being verified**, and the bank's reason if it can't verify them

**With the sample institution account**

- See connected businesses and their consent status
- See each business's sample score until its consent expires
- Open a sample credit report with simulated DTI and CIC sections
- Review a dispute, then correct the record or keep it and explain why
- With the rural bank (Dalisay Rural Bank, two connected businesses): mark a month of submitted cash records as **Verified** or **Unable to verify** with a reason. The MSME's records stay as it reported them

**Regulator view** (`/regulator`)

- See fictional totals for about 1,200 MSMEs: score distribution, results by industry and size, lending by month, and open and resolved disputes. Groups under 10 show no figures. It uses no registered or sample business data

### Try the dispute process

1. Open the [website](https://ucrs-ph.vercel.app), choose **Log in**, then **Continue as the MSME**. You don't need a password.
2. Open **Debts and loans**. Dispute the missed payment due on November 15, 2026.
3. Choose **Switch to institution**, then **Review disputes**. Open the Dela Cruz dispute and mark the payment as paid.
4. Choose **Switch to MSME**. The sample score changes from 76 to 82, and the outstanding debt drops from ₱47,000 to ₱42,000.

Use one browser tab and the site's own links. Reloading the page resets changes in the sample accounts.

### Try the cash-based scenario

1. Choose **Log in**, then **Continue as the MSME** under *Cash-based business*. The records show **Being verified**.
2. Choose **Switch to institution**, then **Record review**.
3. Choose **Unable to verify** and enter a reason, or **Mark as verified**.
4. Choose **Switch to MSME**, then **Transaction history**. The records keep what the MSME reported, with the new status and the bank's reason.

## Simulated features

These exist only in the sample accounts and use made-up data. Registered accounts never show them, and CreditReady isn't connected to DTI, CIC or CRDPh.

- DTI registration records (`lib/external-sample.js`)
- CIC credit accounts and inquiries. They don't change the CreditReady score
- The regulator view's totals
- The cash records, the sample file and the rural bank's review

Information held by CIC is disputed with CIC. CreditReady links to https://www.creditinfo.gov.ph/dispute/ and doesn't send or track those disputes. Disputes about records in CreditReady are handled in CreditReady.

## Current limits

- **No outside connections:** the site doesn't connect to any bank, e-wallet or lender.
- **Sample accounts:** changes aren't saved. Only registered accounts use the database.
- **Untested scores:** the score hasn't been tested for lending. Sample account scores are fixed examples.
- **Basic accounts:** details, email addresses and institutions aren't verified. Forgotten passwords can't be reset.
- **Limited loan details:** installments are monthly, with the same amount each time. They can only be paid in full or missed. A dispute can't change a loan's due dates or installment amounts, or remove a record.
- **Limited sample disputes:** in the sample accounts, only the missed payment can be disputed.
- **Not built yet:** proof uploads, CSV uploads, the mock API, the admin page, a regulator page for real data, real cash-record verification for registered accounts, and the full set of sample data.
- **Score inputs:** credit limits, credit types and credit applications aren't collected, so "amount owed" uses the share of loans still unpaid, and "types of credit" uses the kinds of lender.

## How records and scores work

**Matching**

- Transactions match if they have the same institution and type, their dates are within 3 days, and their amounts are within 5%. Different reference numbers never match.
- Loans match by institution and reference number. If the release dates are more than 3 days apart, or the amounts differ by more than 5%, the site opens a dispute.
- A payment recorded by the MSME is compared with the lender's result for that installment.
- Matching records become **Verified**. If records have the same reference number or installment but different details, they become **Disputed**. Each pair counts once, using the institution's version.

**Disputes**

Only the institution that submitted a record can correct it. A correction marks the record as **Verified** and updates the score. If the institution keeps the record, it must explain why, and the record stays **Disputed**. Opening a dispute doesn't change the score. The history shows the old and new values, who made the change and when.

**Score**

The group's five criteria are based on the ones the CIC website lists. They are not CIC's formula.

| Criterion | Factor | Points |
| --- | --- | ---: |
| Payment history (35) | Repayment of loans | 15 |
| | Late payments | 8 |
| | Missed payments | 12 |
| Amount owed (20) | Total outstanding debt, compared with income | 12 |
| | Share of loans still unpaid | 8 |
| Length of credit history (10) | Age of the oldest loan | 10 |
| Types of credit (5) | Kinds of lenders | 5 |
| New credit (5) | Loans opened in the last 12 months | 5 |
| Business cash flow (25) | Monthly cash flow | 10 |
| | Business activity | 5 |
| | Steady sales | 5 |
| | Matching records | 5 |

Grades are **A** (80 to 100), **B** (65 to 79), **C** (50 to 64) and **D** (below 50). A score needs records from at least 3 completed months and uses up to the last 12. Factors that can't be measured are left out, and the rest are scaled to 100. The three payment history factors use only installments reported by institutions. Loans the MSME reports still count toward the amount owed, length of credit history, types of credit and new credit. If no paid or missed installments have been reported in the last 12 months, the score shows **Limited credit history**. The points and rules are in `lib/score.js`.

## Built with

- [Next.js](https://nextjs.org) and [React](https://react.dev), using JavaScript
- [Tailwind CSS](https://tailwindcss.com)
- [Supabase](https://supabase.com) Postgres for registered accounts, using [node-postgres](https://node-postgres.com)
- [Vercel](https://vercel.com) for hosting

## Run it on your computer

You need [Git](https://git-scm.com) and [Node.js](https://nodejs.org) 22 or later.

```bash
git clone https://github.com/ZeratusV/UCRS-PH-PROJECT.git
cd UCRS-PH-PROJECT
npm install
npm run dev
```

Open the address shown in the terminal, usually http://localhost:3000. The sample accounts work without a database.

To use registration, copy `.env.example` to `.env.local`. Set `POSTGRES_URL` to your Supabase or local Postgres connection address and `PRIVACY_CONTACT_EMAIL` to the public privacy contact. Registration stays closed until both are set. Never commit `.env.local`.

### Set up the database

The site runs [`supabase/schema.sql`](supabase/schema.sql) automatically the first time it uses an empty database. You can also open **SQL Editor** in Supabase, paste in the whole file and choose **Run**. It's safe to run again because it doesn't change or delete saved data.

Information sharing added two columns, `msmes.disclosure` and `consents.shared`. A site that already has the tables gets them the next time it starts, because the site runs the file again when they are missing. You can also paste the last block of the file (the two `ALTER TABLE` commands) into **SQL Editor**. Existing accounts and approvals start with debt repayment only.

The tables are in a private area called `ph_ucrs`, with row-level security turned on. Don't add `ph_ucrs` to Supabase's **Exposed schemas**. The site doesn't use Supabase's Data API, so you can turn it off.

On Vercel, connect Supabase to the project and check that `POSTGRES_URL` is set for **Production**. Add `PRIVACY_CONTACT_EMAIL`, then redeploy.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the site for development |
| `npm test` | Tests the record, loan, matching, score, registration, password and database connection rules |
| `npm run build` | Builds the site for production |
| `npm start` | Runs the site after it is built |

## Project files

| Location | What's inside |
| --- | --- |
| `app/` | Pages and shared styles |
| `app/account/` | Pages for registered MSMEs and institutions |
| `app/actions.js` | Registration, login, consent and account deletion actions |
| `app/record-actions.js` | Record, loan, payment and dispute actions |
| `components/` | Shared parts of the site, such as tables, charts and pop-ups |
| `lib/sample-data.js` | The fictional businesses, records and scores, and the two pairs of sample accounts |
| `lib/external-sample.js` | The simulated DTI and CIC records and the regulator totals |
| `lib/records.js` | Cash flow rules, plus the sample accounts' dispute, debt and consent rules |
| `lib/account-rules.js` | Registration, record and password rules |
| `lib/account-data.js` | Loads records and checks consent |
| `lib/loan-rules.js` | Loan, payment and correction rules |
| `lib/matching.js` | Rules for matching both sides' records |
| `lib/reconcile.js` | Saves matches, disputes and change history |
| `lib/score.js` | Score points and rules |
| `lib/profile.js` | Combines records into one financial profile |
| `lib/db.js` | Database connection |
| `supabase/schema.sql` | Private database tables |
| `lib/supabase-ca.js` | Supabase's public certificates, used to check the connection |
| `lib/session.js` | Login sessions and attempt limits |
| `lib/*.test.mjs` | Tests for the rules |

## Credits

A project by **Czarina Castor and group**.
