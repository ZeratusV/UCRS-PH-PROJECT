import { randomUUID } from "node:crypto";
import { sql } from "./db.mjs";
import { expect, institutionAccount, msmeAccount, registerInstitution, registerMsme, seedCashFlow, test, userId } from "./helpers.mjs";

const SECRET = "QA-Secret-Purpose";
const consent = async (msmeEmail, institutionEmail) =>
  (
    await sql(
      `SELECT c.status, c.shared, c.expires_at, c.granted_at, now() AS now FROM ph_ucrs.consents c
       JOIN ph_ucrs.users m ON m.id = c.msme_id JOIN ph_ucrs.users i ON i.id = c.institution_id WHERE m.email = $1 AND i.email = $2`,
      [msmeEmail, institutionEmail],
    )
  )[0];

async function request(institutionPage, msme, { wait = true } = {}) {
  await institutionPage.goto("/account");
  await institutionPage.getByLabel("DTI registration or business permit number").fill(msme.idNumber);
  await institutionPage.getByRole("button", { name: "Request access" }).click();
  if (wait) await expect(institutionPage.getByText("Request sent.")).toBeVisible();
}

// Approves on the Access page and returns the question that was asked.
async function approve(msmePage) {
  await msmePage.goto("/account/access");
  let asked = "";
  msmePage.once("dialog", (dialog) => {
    asked = dialog.message();
    dialog.accept();
  });
  await msmePage.getByRole("button", { name: /^Approve/ }).click();
  await expect(msmePage.getByText(/Sees:/)).toBeVisible();
  return asked;
}

// A loan from the institution with a distinctive purpose, and one missed installment.
async function seedLoan(msmeEmail, institutionEmail) {
  const [msme, institution] = [await userId(msmeEmail), await userId(institutionEmail)];
  const loan = `qa-loan-${randomUUID()}`;
  await sql(
    `INSERT INTO ph_ucrs.loans (id, msme_id, institution_id, lender_name, source, reference_no, principal, purpose, date_released, verification)
     VALUES ($1, $2, $3, 'QA Lender', 'institution', $4, 51234, $5, date '2026-01-10', 'institution_reported')`,
    [loan, msme, institution, `QA-${loan.slice(-6)}`, SECRET],
  );
  const rows = [["2026-08-10", "paid_on_time"], ["2026-09-10", "paid_late"], ["2026-10-10", "missed"], ["2026-12-20", "pending"]];
  for (const [i, [due, status]] of rows.entries()) {
    await sql(
      `INSERT INTO ph_ucrs.repayments (id, loan_id, due_date, amount_due, payment_status, paid_on, amount_paid, verification)
       VALUES ($1, $2, $3, 5000, $4, CASE WHEN $4 IN ('paid_on_time','paid_late') THEN $3::date END, CASE WHEN $4 IN ('paid_on_time','paid_late') THEN 5000 END, 'institution_reported')`,
      [`${loan}-${i}`, loan, due, status],
    );
  }
}

const settingsBox = (page) => page.locator("section", { has: page.getByRole("heading", { name: "Information you share" }) });

test.describe("requesting and approving access", () => {
  test("requests are checked, can be declined and asked again, and approval lasts 18 months", async ({ session }) => {
    const [msme, institution] = [msmeAccount(10), institutionAccount(10)];
    const [msmePage, institutionPage] = [await session(), await session()];
    await registerMsme(msmePage, msme, { income: true });
    await registerInstitution(institutionPage, institution);

    // The request form asks for one thing only: the business's number. It can't ask for categories.
    await institutionPage.goto("/account");
    await expect(institutionPage.getByLabel("DTI registration or business permit number")).toBeVisible();
    await expect(institutionPage.locator("main form input:not([type=hidden])")).toHaveCount(1);

    await request(institutionPage, { idNumber: "AB" }, { wait: false });
    await expect(institutionPage.locator('p[role="alert"]')).toContainText("Enter the business's DTI registration or permit number");
    await request(institutionPage, { idNumber: "QA00000000NOBODY" }, { wait: false });
    await expect(institutionPage.locator('p[role="alert"]')).toContainText("No business is registered with that number");
    await request(institutionPage, msme);
    await expect(institutionPage.getByText("Request sent.")).toBeVisible();
    await expect(institutionPage.getByRole("cell", { name: "Waiting for approval" })).toBeVisible();
    await request(institutionPage, msme, { wait: false });
    await expect(institutionPage.locator('p[role="alert"]')).toContainText("already have access or a pending request");

    // The business sees who asked, with a clear warning, and can decline.
    await msmePage.goto("/account/access");
    await expect(msmePage.getByText("Anyone can register as an institution")).toBeVisible();
    await expect(msmePage.getByText(institution.name)).toBeVisible();
    await expect(msmePage.getByText("Not verified")).toBeVisible();
    await msmePage.getByRole("button", { name: /^Decline/ }).click();
    await expect(msmePage.getByText("Declined")).toBeVisible();
    expect((await consent(msme.email, institution.email)).status).toBe("declined");

    // After a decline, the institution can ask again.
    await request(institutionPage, msme);
    await expect(institutionPage.getByText("Request sent.")).toBeVisible();
    expect((await consent(msme.email, institution.email)).status).toBe("requested");

    const asked = await approve(msmePage);
    expect(asked).toContain("18 months");
    expect(asked).toContain("Income");
    expect(asked).toContain("Debt repayment");
    expect(asked).not.toContain("Expenses");

    const row = await consent(msme.email, institution.email);
    expect(row.status).toBe("granted");
    expect(row.shared).toEqual(["income", "repayments"]);
    // 18 months, give or take a day for month lengths.
    const months = (await sql("SELECT EXTRACT(EPOCH FROM ($1::timestamptz - $2::timestamptz)) / 86400 AS days", [row.expires_at, row.granted_at]))[0].days;
    expect(Number(months)).toBeGreaterThan(18 * 28);
    expect(Number(months)).toBeLessThan(18 * 31 + 1);
    await expect(msmePage.getByText(/Sees: Income, Debt repayment\. Access ends/)).toBeVisible();
  });

  test("an institution sees only what the business shared, on screen and in the page data", async ({ session }) => {
    const [msme, institution] = [msmeAccount(11), institutionAccount(11)];
    const [msmePage, institutionPage] = [await session(), await session()];
    await registerMsme(msmePage, msme, { income: true });
    await registerInstitution(institutionPage, institution);
    await seedCashFlow(msme.email);
    await seedLoan(msme.email, institution.email);
    await request(institutionPage, msme);
    await approve(msmePage);

    const id = await userId(msme.email);
    const profile = `/account/business/${id}`;
    await institutionPage.goto(profile);
    const main = institutionPage.locator("main");
    await expect(main.getByText("Shared with you")).toBeVisible();
    await expect(main.getByText("Income, Debt repayment")).toBeVisible();
    // Income shows. Expenses don't.
    await expect(main.getByRole("cell", { name: "Sales" }).first()).toBeVisible();
    await expect(main.getByRole("cell", { name: /Stock or inventory/ })).toHaveCount(0);
    // The loan keeps its lender and installments, but not its amount, purpose or date.
    const loanRow = main.getByRole("row", { name: /^QA Lender QA-/ });
    await expect(loanRow).toContainText("Not shared");
    await expect(main.getByText(SECRET)).toHaveCount(0);
    await expect(main.getByRole("heading", { name: "Repayment history by lender" })).toBeVisible();
    // Factors that need hidden information aren't scored.
    await expect(main.getByRole("heading", { name: "Monthly cash flow" })).toBeVisible();
    await expect(main.locator("li", { hasText: "Monthly cash flow" })).toContainText("Not measured");
    await expect(main.locator("li", { hasText: "Age of oldest loan" })).toContainText("Not measured");

    // The same holds in the raw page and the data sent to the browser, and in the printable report.
    for (const path of [profile, `${profile}/report`]) {
      const raw = await (await institutionPage.request.get(path)).text();
      expect(raw, path).not.toContain(SECRET);
      expect(raw, path).not.toContain("QA inventory");
      expect(raw, path).not.toContain("51234");
    }
    await institutionPage.goto(`${profile}/report`);
    await expect(institutionPage.getByText("Not shared by the business.")).toBeVisible();

    // The business itself still sees everything.
    await msmePage.goto("/account/profile");
    await expect(msmePage.locator("main")).toContainText("Financial Reliability Score");
    await msmePage.goto("/account/loans");
    await expect(msmePage.locator("main")).toContainText(SECRET);
  });

  test("choosing less takes effect at once, and choosing more doesn't widen an approval that already exists", async ({ session }) => {
    const [msme, institution] = [msmeAccount(12), institutionAccount(12)];
    const [msmePage, institutionPage] = [await session(), await session()];
    await registerMsme(msmePage, msme, { income: true, expenses: true });
    await registerInstitution(institutionPage, institution);
    await seedCashFlow(msme.email);
    await request(institutionPage, msme);
    await approve(msmePage);
    const profile = `/account/business/${await userId(msme.email)}`;

    await institutionPage.goto(profile);
    await expect(institutionPage.getByRole("cell", { name: "Sales" }).first()).toBeVisible();
    await expect(institutionPage.getByRole("cell", { name: /Stock or inventory/ }).first()).toBeVisible();

    // Take income away.
    await msmePage.goto("/account/settings");
    await settingsBox(msmePage).getByRole("checkbox", { name: /^Income/ }).uncheck();
    await settingsBox(msmePage).getByRole("button", { name: "Save" }).click();
    await expect.poll(async () => (await consent(msme.email, institution.email)).shared).toEqual(["expenses", "repayments"]);
    await institutionPage.reload();
    await expect(institutionPage.getByRole("cell", { name: "Sales" })).toHaveCount(0);
    await expect(institutionPage.getByRole("cell", { name: /Stock or inventory/ }).first()).toBeVisible();

    // Take everything optional away. With no income or expenses, there is no score, and the page says why.
    await settingsBox(msmePage).getByRole("checkbox", { name: /^Expenses/ }).uncheck();
    await settingsBox(msmePage).getByRole("button", { name: "Save" }).click();
    await expect.poll(async () => (await consent(msme.email, institution.email)).shared).toEqual(["repayments"]);
    await institutionPage.reload();
    await expect(institutionPage.getByText("No score yet")).toBeVisible();
    await expect(institutionPage.getByText("Not shared by the business.")).toBeVisible();

    // Add everything back. The existing approval stays narrow.
    for (const name of [/^Income/, /^Expenses/, /^Loan receipts/]) await settingsBox(msmePage).getByRole("checkbox", { name }).check();
    await settingsBox(msmePage).getByRole("button", { name: "Save" }).click();
    await expect.poll(async () => (await sql("SELECT disclosure FROM ph_ucrs.msmes m JOIN ph_ucrs.users u ON u.id = m.user_id WHERE u.email = $1", [msme.email]))[0].disclosure)
      .toEqual(["income", "expenses", "loans", "repayments"]);
    expect((await consent(msme.email, institution.email)).shared).toEqual(["repayments"]);
    await institutionPage.reload();
    await expect(institutionPage.getByRole("cell", { name: "Sales" })).toHaveCount(0);

    // Only a new approval picks up the wider choice.
    await msmePage.goto("/account/access");
    msmePage.once("dialog", (dialog) => dialog.accept());
    await msmePage.getByRole("button", { name: /^Cancel access/ }).click();
    await expect(msmePage.getByText("Cancelled")).toBeVisible();
    await request(institutionPage, msme);
    await expect(institutionPage.getByText("Request sent.")).toBeVisible();
    await approve(msmePage);
    expect((await consent(msme.email, institution.email)).shared).toEqual(["income", "expenses", "loans", "repayments"]);
    await institutionPage.goto(profile);
    await expect(institutionPage.getByRole("cell", { name: "Sales" }).first()).toBeVisible();
  });
});

test.describe("ending and expiring access", () => {
  test("cancelling access ends the institution's view and keeps the account and its records", async ({ session }) => {
    const [msme, institution] = [msmeAccount(13), institutionAccount(13)];
    const [msmePage, institutionPage] = [await session(), await session()];
    await registerMsme(msmePage, msme, { income: true });
    await registerInstitution(institutionPage, institution);
    await seedCashFlow(msme.email);
    await request(institutionPage, msme);
    await approve(msmePage);
    const id = await userId(msme.email);
    await institutionPage.goto(`/account/business/${id}`);
    await expect(institutionPage.getByRole("heading", { name: msme.business })).toBeVisible();
    // The business can see that the institution looked.
    await msmePage.goto("/account/access");
    await expect(msmePage.getByText("Who viewed your profile")).toBeVisible();
    await expect(msmePage.locator("li", { hasText: institution.name }).last()).toBeVisible();

    msmePage.once("dialog", (dialog) => dialog.accept());
    await msmePage.getByRole("button", { name: /^Cancel access/ }).click();
    await expect(msmePage.getByText("Cancelled")).toBeVisible();
    expect((await consent(msme.email, institution.email)).status).toBe("revoked");

    // The institution can no longer open the profile, the report, or the submit page.
    for (const path of [`/account/business/${id}`, `/account/business/${id}/report`, `/account/business/${id}/submit`]) {
      await institutionPage.goto(path);
      await expect(institutionPage.getByRole("heading", { name: "You don't have access to this business" }), path).toBeVisible();
    }
    // Account and records are untouched, and the MSME can still log in and use the site.
    expect((await sql("SELECT count(*)::int AS n FROM ph_ucrs.transactions WHERE msme_id = $1", [id]))[0].n).toBe(60);
    await msmePage.goto("/account/records");
    await expect(msmePage.getByRole("heading", { name: "Your records" })).toBeVisible();
    // Without consent the institution sees the number it searched for, not the business name.
    await institutionPage.goto("/account");
    await expect(institutionPage.getByText(msme.business)).toHaveCount(0);
    await expect(institutionPage.getByText(msme.idNumber)).toBeVisible();
  });

  test("access ends when the 18 months are over", async ({ session }) => {
    const [msme, institution] = [msmeAccount(14), institutionAccount(14)];
    const [msmePage, institutionPage] = [await session(), await session()];
    await registerMsme(msmePage, msme);
    await registerInstitution(institutionPage, institution);
    await request(institutionPage, msme);
    await approve(msmePage);
    const id = await userId(msme.email);
    await institutionPage.goto(`/account/business/${id}`);
    await expect(institutionPage.getByRole("heading", { name: msme.business })).toBeVisible();

    await sql("UPDATE ph_ucrs.consents SET expires_at = now() - interval '1 minute' WHERE msme_id = $1", [id]);
    await institutionPage.goto(`/account/business/${id}`);
    await expect(institutionPage.getByRole("heading", { name: "You don't have access to this business" })).toBeVisible();
    await msmePage.goto("/account/access");
    await expect(msmePage.getByText("Expired")).toBeVisible();
    await institutionPage.goto("/account");
    await expect(institutionPage.getByText(msme.business)).toHaveCount(0);
    // An expired approval can be asked for again.
    await request(institutionPage, msme);
    await expect(institutionPage.getByText("Request sent.")).toBeVisible();
    expect((await consent(msme.email, institution.email)).status).toBe("requested");
  });

  test("an institution without consent can't see a business, and one business's data never shows in another account", async ({ session }) => {
    const [msmeA, msmeB] = [msmeAccount(15), msmeAccount(16)];
    const [instA, instB] = [institutionAccount(15), institutionAccount(16)];
    const pages = { a: await session(), b: await session(), ia: await session(), ib: await session() };
    await registerMsme(pages.a, msmeA, { income: true, expenses: true, loans: true });
    await registerMsme(pages.b, msmeB);
    await registerInstitution(pages.ia, instA);
    await registerInstitution(pages.ib, instB);
    await seedCashFlow(msmeA.email);
    await seedLoan(msmeA.email, instA.email);
    await request(pages.ia, msmeA);
    await approve(pages.a);
    const [idA, idB] = [await userId(msmeA.email), await userId(msmeB.email)];

    // Institution B has no consent from A.
    const viewsBefore = (await sql("SELECT count(*)::int AS n FROM ph_ucrs.profile_views WHERE msme_id = $1", [idA]))[0].n;
    for (const path of [`/account/business/${idA}`, `/account/business/${idA}/report`, `/account/business/${idA}/submit`]) {
      await pages.ib.goto(path);
      await expect(pages.ib.getByRole("heading", { name: "You don't have access to this business" }), path).toBeVisible();
      const raw = await (await pages.ib.request.get(path)).text();
      expect(raw, path).not.toContain(SECRET);
      expect(raw, path).not.toContain(msmeA.business);
    }
    // A refused look isn't recorded as a view.
    expect((await sql("SELECT count(*)::int AS n FROM ph_ucrs.profile_views WHERE msme_id = $1", [idA]))[0].n).toBe(viewsBefore);

    // Institution A has consent from A, not from B.
    await pages.ia.goto(`/account/business/${idB}`);
    await expect(pages.ia.getByRole("heading", { name: "You don't have access to this business" })).toBeVisible();
    // Made-up and badly formed IDs are refused too, without an error page.
    for (const bad of ["not-a-real-id", "'; DROP TABLE ph_ucrs.users; --", "%00", "a".repeat(80)]) {
      const response = await pages.ia.request.get(`/account/business/${encodeURIComponent(bad)}`);
      expect(response.status(), bad).toBeLessThan(500);
    }

    // MSME B sees none of A's records.
    await pages.b.goto("/account/records");
    await expect(pages.b.locator("main")).not.toContainText("QA sales");
    await pages.b.goto("/account/loans");
    await expect(pages.b.locator("main")).not.toContainText(SECRET);
    // The users table is intact after those requests.
    expect((await sql("SELECT count(*)::int AS n FROM ph_ucrs.users WHERE email LIKE 'qa-%'"))[0].n).toBeGreaterThanOrEqual(4);
  });
});
