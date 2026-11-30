# PH-UCRS

PH-UCRS stands for **Philippine Universal Credit Record System**. It is a student prototype by **Czarina Castor and group** that explores how lenders could get a fuller picture of a small business's finances.

**Website:** https://ucrs-ph.vercel.app

> [!IMPORTANT]
> This is a student project, not a real credit service or a government website. It is not affiliated with any institution shown. Institution names are real, but all businesses, people, records, scores and disputes are fictional. Please don't enter real personal or business information.

## The problem

Micro, small and medium enterprises (MSMEs) in the Philippines often struggle to get loans. Many have limited collateral, short credit histories, informal financial records and uncertain cash flow. This makes it hard for lenders to judge whether a business can repay. The gap between what a business knows and what a lender can see is called **information asymmetry**.

The group's concept paper notes that the Magna Carta for MSMEs requires banks to set aside at least 8% of their loan portfolio for micro and small enterprises and 2% for medium enterprises. It says incomplete records lead lenders to limit loans to new applicants and raise interest rates for existing borrowers.

## The idea

1. **Institutions share data.** Banks, e-wallets and lenders share records only for businesses that gave consent.
2. **MSMEs keep records.** Business owners track their income, expenses and debts.
3. **Both sides' records come together.** One profile and a Financial Reliability Score help lenders understand the business, even if it has little borrowing history.

Each consent is meant to last two years. Records are labeled **Self-reported**, **Institution-reported**, **Disputed** or **Verified**.

## How it relates to existing programs

This table summarizes the group's concept paper.

| Program | Gap described in the paper | What PH-UCRS could add |
| --- | --- | --- |
| Credit Information Corporation (CIC) | Focuses on credit and borrowing records, so businesses with little borrowing history may have limited information | Business transactions, income and expenses, shared with permission |
| BSP Credit Risk Database (CRDPh) | Uses anonymized data, so it doesn't show an individual borrower's history | Individual MSME profiles with cash flow information |
| BSP Open Finance Framework (Circular No. 1122) | Sets rules for sharing data, but isn't an MSME credit scoring system | One place to organize shared data and create reports for lenders |
| Credit Surety Fund (CSF) | Mainly helps with collateral, not scattered financial information | More financial information for lenders to consider |

## What you can do on the site

**As an MSME**

- See a sample score, cash flow, debts and recent activity
- Search and filter transactions
- See records and consent end dates for each connected institution
- Dispute a missed payment and read the institution's decision
- Keep a list of document names (files are not uploaded)

**As an institution**

- See connected businesses and their consent status
- See each business's sample score until its consent expires
- Review a dispute, then correct the record or keep it and explain why

### Try the dispute process

1. Open the [website](https://ucrs-ph.vercel.app), choose **Log in**, then **Continue as the MSME**. You don't need a password.
2. Open **Debts and loans**. Dispute the missed payment due on November 15, 2026.
3. Choose **Switch to institution**, then **Review disputes**. Open the Dela Cruz dispute and mark the payment as paid.
4. Choose **Switch to MSME**. The sample score changes from 76 to 82, and the outstanding debt drops from ₱47,000 to ₱42,000.

Use one browser tab and the site's own links. Reloading the page resets all changes.

## Current limits

- **Sample data only:** there is no database, and the site doesn't connect to any bank, e-wallet or lender.
- **Fixed scores:** scores are examples. There is no scoring formula yet.
- **No real accounts:** registration isn't open, and the form doesn't save or send anything.
- **Limited disputes:** only the sample missed payment can be disputed.
- **Not built yet:** adding records, requesting or canceling consent, uploading files and creating lender reports.

## Built with

- [Next.js](https://nextjs.org) and [React](https://react.dev), using JavaScript
- [Tailwind CSS](https://tailwindcss.com)
- [Vercel](https://vercel.com) for hosting

## Run it on your computer

You need [Git](https://git-scm.com) and [Node.js](https://nodejs.org) 22 or later.

```bash
git clone https://github.com/ZeratusV/UCRS-PH-PROJECT.git
cd UCRS-PH-PROJECT
npm install
npm run dev
```

Open the address shown in the terminal, usually http://localhost:3000. You don't need a database or any environment variables.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the site for development |
| `npm test` | Tests the dispute, cash flow, debt and consent rules |
| `npm run build` | Builds the site for production |
| `npm start` | Runs the site after it is built |

## Project files

| Location | What's inside |
| --- | --- |
| `app/` | Pages and shared styles |
| `components/` | Shared parts of the site, such as tables, charts and pop-ups |
| `lib/sample-data.js` | The fictional businesses, records and scores |
| `lib/records.js` | Dispute, cash flow, debt and consent rules |
| `lib/records.test.mjs` | Tests for those rules |

## Credits

A project by **Czarina Castor and group**.
