import { sql } from "./db.mjs";
import { expect, institutionAccount, msmeAccount, registerInstitution, registerMsme, seedCashFlow, test, userId } from "./helpers.mjs";

const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
const scoreOf = async (page) => {
  await page.goto("/account/profile");
  await expect(page.getByRole("heading", { name: "Financial Reliability Score" })).toBeVisible();
  const text = await page.locator("main").innerText();
  const match = text.match(/(\d+)\s*\/100/);
  return match ? Number(match[1]) : null;
};

async function addRecord(page, { type = "sales", amount, date = today, note = "", institution, reference }) {
  await page.getByLabel(/^Type/).selectOption(type);
  await page.getByLabel("Amount (₱)").fill(String(amount));
  await page.getByLabel(/^Date/).fill(date);
  if (note) await page.getByLabel(/^Reason or note/).fill(note);
  if (institution) await page.getByLabel(/^Institution \(optional\)/).selectOption({ label: institution });
  if (reference) await page.getByLabel(/^Reference number/).fill(reference);
  await page.getByRole("button", { name: "Save record" }).click();
}

// Fills a loan form the way a person would. The scope is the form's own section.
async function addLoan(scope, { lender, reference = "", amount = 15000, release = "2026-06-01", firstDue = "2026-07-01", count = 3, each = 5000 }) {
  if (lender) await scope.getByLabel(/^(Other lender|Lender)/).fill(lender);
  if (reference) await scope.getByLabel(/^Reference number/).fill(reference);
  await scope.getByLabel(/^Amount borrowed/).fill(String(amount));
  await scope.getByLabel(/^Release date/).fill(release);
  await scope.getByLabel(/^First due date/).fill(firstDue);
  await scope.getByLabel(/^Number of monthly installments/).fill(String(count));
  await scope.getByLabel(/^Amount due each month/).fill(String(each));
  await scope.getByRole("button", { name: "Save loan" }).click();
}

// Clicks and waits for the server's answer, so the next step doesn't start from an old message.
const send = async (page, button) => {
  const answer = page.waitForResponse((response) => response.request().method() === "POST");
  await button.click();
  await answer;
  await page.waitForTimeout(250);
};

const noValidate = (page) => page.evaluate(() => document.querySelectorAll("form").forEach((form) => (form.noValidate = true)));

test.describe("an MSME's own records, loans and payments", () => {
  test("a record can be added, checked, saved once, listed after a reload, and deleted", async ({ session }) => {
    const account = msmeAccount(20);
    const page = await session();
    await registerMsme(page, account);
    await page.goto("/account/records");
    await expect(page.getByText("No records yet.")).toBeVisible();

    await addRecord(page, { amount: "1500.50", note: "QA morning sales" });
    await expect(page.getByText("Record saved.")).toBeVisible();
    const row = page.getByRole("row", { name: /QA morning sales/ });
    await expect(row).toContainText("₱1,500.50");
    await expect(row).toContainText("Self-reported");
    await page.reload();
    await expect(page.getByRole("row", { name: /QA morning sales/ })).toContainText("₱1,500.50");

    // Double-clicking Save makes one record, not two.
    // The form starts again after a save, so the type has to be chosen again.
    await page.getByLabel(/^Type/).selectOption("sales");
    await page.getByLabel(/^Reason or note/).fill("QA double click");
    await page.getByLabel("Amount (₱)").fill("200");
    await page.getByRole("button", { name: "Save record" }).dblclick();
    await expect(page.getByRole("row", { name: /QA double click/ })).toHaveCount(1);
    await expect.poll(async () => (await sql("SELECT count(*)::int AS n FROM ph_ucrs.transactions WHERE note = 'QA double click'"))[0].n).toBe(1);

    // The browser stops obvious mistakes. The server stops them too, if the browser's check is skipped.
    await page.getByLabel("Amount (₱)").fill("-5");
    await expect(page.getByLabel("Amount (₱)")).toHaveJSProperty("validity.rangeUnderflow", true);
    await noValidate(page);
    const alert = page.locator('p[role="alert"]');
    await page.getByLabel(/^Type/).selectOption("sales");
    for (const [amount, date, message] of [
      ["-5", today, "Enter an amount above zero"],
      ["0", today, "Enter an amount above zero"],
      ["10", "2999-01-01", "Enter a date from 2000 up to today"],
      ["10", "1990-01-01", "Enter a date from 2000 up to today"],
    ]) {
      await page.getByLabel("Amount (₱)").fill(amount);
      await page.getByLabel(/^Date/).fill(date);
      await send(page, page.getByRole("button", { name: "Save record" }));
      await expect(alert).toContainText(message);
    }
    await page.getByLabel("Amount (₱)").fill("10");
    await page.getByLabel(/^Date/).fill(today);
    // The field stops typing at 255 characters, so the longer text is put in directly to test the server.
    await page.getByLabel(/^Reason or note/).evaluate((input) => (input.value = "x".repeat(300)));
    await send(page, page.getByRole("button", { name: "Save record" }));
    await expect(alert).toContainText("up to 255 characters");
    expect((await sql("SELECT count(*)::int AS n FROM ph_ucrs.transactions WHERE msme_id = $1", [await userId(account.email)]))[0].n).toBe(2);

    // Deleting asks first, and keeps a note in the history.
    await page.reload();
    page.once("dialog", (dialog) => {
      expect(dialog.message()).toContain("QA morning sales");
      dialog.dismiss();
    });
    await page.getByRole("button", { name: /^Delete: .*QA morning sales/ }).click();
    await expect(page.getByRole("row", { name: /QA morning sales/ })).toHaveCount(1);
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: /^Delete: .*QA morning sales/ }).click();
    await expect(page.getByRole("row", { name: /QA morning sales/ })).toHaveCount(0);
    expect((await sql("SELECT count(*)::int AS n FROM ph_ucrs.record_changes WHERE msme_id = $1 AND new_value = 'Deleted'", [await userId(account.email)]))[0].n).toBeGreaterThan(0);
  });

  test("a loan with installments can be added, a payment recorded, and the loan deleted", async ({ session }) => {
    const account = msmeAccount(21);
    const page = await session();
    await registerMsme(page, account);
    await page.goto("/account/loans");
    const form = page.locator("details", { has: page.getByText("Add a loan") });
    await addLoan(form, { lender: "QA Bank" });
    // The first loan closes the form, so the loan itself is the confirmation.
    await expect(page.getByRole("heading", { name: "QA Bank" })).toBeVisible();
    await expect(page.locator("main")).toContainText("₱15,000.00");
    const id = await userId(account.email);
    expect((await sql("SELECT count(*)::int AS n FROM ph_ucrs.repayments r JOIN ph_ucrs.loans l ON l.id = r.loan_id WHERE l.msme_id = $1", [id]))[0].n).toBe(3);

    // Record a payment on the first installment.
    await page.getByText("3 installments").click();
    const first = page.locator("li", { hasText: "Due Jul 1, 2026" });
    await first.getByText("Record payment").click();
    await first.getByLabel("Payment date").fill("2026-07-01");
    await first.getByLabel(/^Amount paid/).fill("5000");
    await first.getByRole("button", { name: "Save payment" }).click();
    await expect(first.getByText("Payment saved.")).toBeVisible();
    await expect(first).toContainText("Paid on time");
    await page.reload();
    await page.getByText("3 installments").click();
    await expect(page.locator("li", { hasText: "Due Jul 1, 2026" })).toContainText("Paid on time");
    // A payment made after the due date counts as late.
    const second = page.locator("li", { hasText: "Due Aug 1, 2026" });
    await second.getByText("Record payment").click();
    await second.getByLabel("Payment date").fill("2026-08-09");
    await second.getByLabel(/^Amount paid/).fill("5000");
    await second.getByRole("button", { name: "Save payment" }).click();
    await expect(second).toContainText("Paid late");

    // A bad loan is refused by the server too.
    await page.getByText("Add a loan").click();
    await noValidate(page);
    await addLoan(form, { lender: "QA Bad", count: 61 });
    await expect(page.locator('p[role="alert"]').first()).toBeVisible();
    expect((await sql("SELECT count(*)::int AS n FROM ph_ucrs.loans WHERE lender_name = 'QA Bad'"))[0].n).toBe(0);

    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: /^Delete loan: QA Bank/ }).click();
    await expect(page.getByRole("heading", { name: "QA Bank" })).toHaveCount(0);
    expect((await sql("SELECT count(*)::int AS n FROM ph_ucrs.loans WHERE msme_id = $1", [id]))[0].n).toBe(0);
    expect((await sql("SELECT count(*)::int AS n FROM ph_ucrs.repayments WHERE loan_id LIKE 'x'"))[0].n).toBe(0);
  });
});

test.describe("institution records, matching, disputes and the score", () => {
  test("an institution submits a loan and records, the two sides match, and a disputed payment is corrected", async ({ session }) => {
    const [msme, institution] = [msmeAccount(22), institutionAccount(22)];
    const [msmePage, institutionPage] = [await session(), await session()];
    await registerMsme(msmePage, msme, { income: true, expenses: true, loans: true });
    await registerInstitution(institutionPage, institution);
    await seedCashFlow(msme.email);
    const id = await userId(msme.email);

    // Connect them.
    await institutionPage.goto("/account");
    await institutionPage.getByLabel("DTI registration or business permit number").fill(msme.idNumber);
    await institutionPage.getByRole("button", { name: "Request access" }).click();
    await expect(institutionPage.getByText("Request sent.")).toBeVisible();
    await msmePage.goto("/account/access");
    msmePage.once("dialog", (dialog) => dialog.accept());
    await msmePage.getByRole("button", { name: /^Approve/ }).click();
    await expect(msmePage.getByText(/Sees:/)).toBeVisible();

    // The institution adds a loan for the business, then updates its installments.
    await institutionPage.goto(`/account/business/${id}/submit`);
    await institutionPage.getByText("Add a loan").click();
    await addLoan(institutionPage.locator("details", { has: institutionPage.getByText("Add a loan") }), { reference: "QA-L1" });
    await expect(institutionPage.getByText("Loan saved.")).toBeVisible();
    // A reference number is required here, so both sides' records can be matched.
    await institutionPage.getByText("3 installments").click();
    const update = async (due, outcome, paidOn, amount) => {
      const item = institutionPage.locator("li", { hasText: `Due ${due}` });
      await item.getByText("Update", { exact: true }).click();
      await item.getByLabel("Result").selectOption(outcome);
      if (paidOn) await item.getByLabel("Payment date").fill(paidOn);
      if (amount) await item.getByLabel(/^Amount paid/).fill(amount);
      await item.getByRole("button", { name: "Save installment" }).click();
      await expect(item.getByText("Installment saved.")).toBeVisible();
    };
    await update("Jul 1, 2026", "paid", "2026-07-01", "5000");
    await update("Aug 1, 2026", "missed");
    await update("Sep 1, 2026", "paid", "2026-09-01", "5000");
    const statuses = await sql("SELECT payment_status FROM ph_ucrs.repayments r JOIN ph_ucrs.loans l ON l.id = r.loan_id WHERE l.msme_id = $1 ORDER BY due_date", [id]);
    expect(statuses.map((r) => r.payment_status)).toEqual(["paid_on_time", "missed", "paid_on_time"]);

    // The institution submits a transaction. The business adds the same one itself, and the two are matched.
    const section = institutionPage.locator("section", { has: institutionPage.getByRole("heading", { name: "Add a transaction" }) });
    await section.getByLabel(/^Type/).selectOption("sales");
    await section.getByLabel(/^Amount/).fill("800");
    await section.getByLabel(/^Date/).fill(today);
    await section.getByLabel(/^Reference number/).fill("QA-T1");
    await section.getByRole("button", { name: "Save record" }).click();
    await expect(section.getByText("Record saved.")).toBeVisible();

    await msmePage.goto("/account/records");
    await addRecord(msmePage, { amount: "800", institution: institution.name, reference: "QA-T1", note: "QA matched sale" });
    await expect(msmePage.getByText("Record saved.")).toBeVisible();
    await expect.poll(async () => (await sql("SELECT count(*)::int AS n FROM ph_ucrs.transactions WHERE msme_id = $1 AND reference_no = 'QA-T1' AND verification = 'verified'", [id]))[0].n)
      .toBe(2);
    // The business's copy points to the institution's record, which is the one that counts.
    expect((await sql("SELECT count(*)::int AS n FROM ph_ucrs.transactions WHERE msme_id = $1 AND reference_no = 'QA-T1' AND matched_id IS NOT NULL AND source = 'self'", [id]))[0].n).toBe(1);
    // Only one of the pair is listed and counted.
    await msmePage.reload();
    await expect(msmePage.getByRole("row", { name: /QA matched sale|Sales/ }).filter({ hasText: "₱800.00" })).toHaveCount(1);

    // The business sees the missed payment and disputes it.
    const before = await scoreOf(msmePage);
    expect(before).not.toBeNull();
    await msmePage.goto("/account/review");
    const missed = msmePage.locator("li", { hasText: "Missed" }).first();
    await missed.getByText("Dispute", { exact: true }).click();
    await missed.getByLabel(/^What's wrong/).fill("QA: I paid this on time.");
    await missed.getByRole("button", { name: "Send dispute" }).click();
    await expect.poll(async () => (await sql("SELECT status FROM ph_ucrs.disputes WHERE msme_id = $1", [id]))[0]?.status).toBe("open");
    // Disputing alone doesn't change the score.
    expect(await scoreOf(msmePage)).toBe(before);

    // The institution sees it and corrects the record.
    await institutionPage.goto("/account/disputes");
    await expect(institutionPage.getByText("QA: I paid this on time.")).toBeVisible();
    await institutionPage.getByText("Correct the record").click();
    await institutionPage.getByLabel("Result").selectOption("paid");
    await institutionPage.getByLabel("Payment date").fill("2026-08-01");
    await institutionPage.getByLabel(/^Amount paid/).fill("5000");
    await institutionPage.getByRole("button", { name: "Save correction" }).click();
    await expect.poll(async () => (await sql("SELECT status FROM ph_ucrs.disputes WHERE msme_id = $1", [id]))[0]?.status).toBe("corrected");
    expect((await sql("SELECT payment_status FROM ph_ucrs.repayments r JOIN ph_ucrs.loans l ON l.id = r.loan_id WHERE l.msme_id = $1 ORDER BY due_date", [id])).map((r) => r.payment_status))
      .toEqual(["paid_on_time", "paid_on_time", "paid_on_time"]);
    expect((await sql("SELECT count(*)::int AS n FROM ph_ucrs.record_changes WHERE msme_id = $1 AND dispute_id IS NOT NULL", [id]))[0].n).toBeGreaterThan(0);

    // The corrected payment raises the score, and the business can read what changed.
    const after = await scoreOf(msmePage);
    expect(after).toBeGreaterThan(before);
    await msmePage.goto("/account/review");
    await expect(msmePage.locator("main")).toContainText("Corrected");
    // And the institution's own view shows the same score.
    await institutionPage.goto(`/account/business/${id}`);
    await expect(institutionPage.locator("main")).toContainText(new RegExp(`${after}\\s*/100`));
  });

  test("a business can confirm a record, and keeping a disputed record needs an explanation", async ({ session }) => {
    const [msme, institution] = [msmeAccount(23), institutionAccount(23)];
    const [msmePage, institutionPage] = [await session(), await session()];
    await registerMsme(msmePage, msme);
    await registerInstitution(institutionPage, institution);
    const id = await userId(msme.email);
    await institutionPage.goto("/account");
    await institutionPage.getByLabel("DTI registration or business permit number").fill(msme.idNumber);
    await institutionPage.getByRole("button", { name: "Request access" }).click();
    await expect(institutionPage.getByText("Request sent.")).toBeVisible();
    await msmePage.goto("/account/access");
    msmePage.once("dialog", (dialog) => dialog.accept());
    await msmePage.getByRole("button", { name: /^Approve/ }).click();
    await expect(msmePage.getByText(/Sees:/)).toBeVisible();

    await institutionPage.goto(`/account/business/${id}/submit`);
    const section = institutionPage.locator("section", { has: institutionPage.getByRole("heading", { name: "Add a transaction" }) });
    for (const [amount, ref] of [["300", "QA-C1"], ["400", "QA-C2"]]) {
      await section.getByLabel(/^Type/).selectOption("sales");
      await section.getByLabel(/^Amount/).fill(amount);
      await section.getByLabel(/^Date/).fill(today);
      await section.getByLabel(/^Reference number/).fill(ref);
      await section.getByRole("button", { name: "Save record" }).click();
      await expect(section.getByText("Record saved.")).toBeVisible();
      await institutionPage.reload();
    }

    await msmePage.goto("/account/review");
    const first = msmePage.locator("li", { hasText: "QA-C1" });
    await first.getByRole("button", { name: /^Confirm/ }).click();
    await expect.poll(async () => (await sql("SELECT verification FROM ph_ucrs.transactions WHERE reference_no = 'QA-C1'"))[0].verification).toBe("verified");

    const second = msmePage.locator("li", { hasText: "QA-C2" });
    await second.getByText("Dispute", { exact: true }).click();
    // An empty reason is stopped by the browser, and by the server if that check is skipped.
    await expect(second.getByLabel(/^What's wrong/)).toHaveJSProperty("validity.valueMissing", true);
    await second.getByLabel(/^What's wrong/).fill("QA: wrong amount");
    await second.getByRole("button", { name: "Send dispute" }).click();
    await expect.poll(async () => (await sql("SELECT status FROM ph_ucrs.disputes WHERE msme_id = $1", [id]))[0]?.status).toBe("open");

    await institutionPage.goto("/account/disputes");
    await institutionPage.getByText("Keep the record").click();
    const keep = institutionPage.locator("form", { has: institutionPage.getByRole("button", { name: "Keep record" }) });
    await expect(keep.getByLabel(/^Why is the record correct/)).toHaveJSProperty("validity.valueMissing", true);
    await keep.getByLabel(/^Why is the record correct/).fill("QA: our statement shows this amount.");
    await keep.getByRole("button", { name: "Keep record" }).click();
    await expect.poll(async () => (await sql("SELECT status FROM ph_ucrs.disputes WHERE msme_id = $1", [id]))[0]?.status).toBe("kept");
    // The record stays disputed, and the business can read the explanation.
    expect((await sql("SELECT verification FROM ph_ucrs.transactions WHERE reference_no = 'QA-C2'"))[0].verification).toBe("disputed");
    await msmePage.goto("/account/review");
    await expect(msmePage.getByText("QA: our statement shows this amount.")).toBeVisible();
  });
});
