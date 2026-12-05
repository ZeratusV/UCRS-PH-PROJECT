import { randomUUID } from "node:crypto";
import { sql } from "./db.mjs";
import { expect, institutionAccount, logIn, msmeAccount, PASSWORD, registerInstitution, registerMsme, seedCashFlow, test, userId } from "./helpers.mjs";

const rows = async (query, params) => (await sql(query, params))[0].n;
const owned = (id) => ({
  users: ["SELECT count(*)::int AS n FROM ph_ucrs.users WHERE id = $1", [id]],
  msmes: ["SELECT count(*)::int AS n FROM ph_ucrs.msmes WHERE user_id = $1", [id]],
  transactions: ["SELECT count(*)::int AS n FROM ph_ucrs.transactions WHERE msme_id = $1", [id]],
  consents: ["SELECT count(*)::int AS n FROM ph_ucrs.consents WHERE msme_id = $1 OR institution_id = $1", [id]],
  sessions: ["SELECT count(*)::int AS n FROM ph_ucrs.sessions WHERE user_id = $1", [id]],
});
const counts = async (id) => Object.fromEntries(await Promise.all(Object.entries(owned(id)).map(async ([k, [q, p]]) => [k, await rows(q, p)])));

async function connect(institutionPage, msmePage, msme) {
  await institutionPage.goto("/account");
  await institutionPage.getByLabel("DTI registration or business permit number").fill(msme.idNumber);
  await institutionPage.getByRole("button", { name: "Request access" }).click();
  await expect(institutionPage.getByText("Request sent.")).toBeVisible();
  await msmePage.goto("/account/access");
  msmePage.once("dialog", (dialog) => dialog.accept());
  await msmePage.getByRole("button", { name: /^Approve/ }).click();
  await expect(msmePage.getByText(/Sees:/)).toBeVisible();
}

test.describe("deleting or withdrawing an account", () => {
  test("the option is on the Settings page, the window explains it, and keeping the account changes nothing", async ({ session }) => {
    const account = msmeAccount(30);
    const page = await session();
    await registerMsme(page, account);
    await seedCashFlow(account.email);
    const id = await userId(account.email);
    const before = await counts(id);

    await page.goto("/account/settings");
    await expect(page.getByRole("heading", { name: "Delete or withdraw account" })).toBeVisible();
    const open = page.getByRole("button", { name: "Delete account" });
    await expect(open).toBeVisible();
    const dialog = page.getByRole("dialog", { name: "Delete your account?" });
    await expect(dialog).toBeHidden();

    await open.click();
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("This can't be undone.");
    await expect(dialog).toContainText("records institutions submitted about your business");
    await expect(dialog).toContainText("Every institution loses access right away");
    await expect(dialog).toContainText("backups may keep a copy");
    // Withdrawing one institution's access is a different action, and the window says where to do it.
    await expect(dialog.getByRole("link", { name: "Access page" })).toHaveAttribute("href", "/account/access");

    // Keeping the account closes the window and leaves everything as it was.
    await dialog.getByRole("button", { name: "Keep my account" }).click();
    await expect(dialog).toBeHidden();
    // Escape also closes it without deleting.
    await open.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await page.reload();
    await expect(page.getByRole("heading", { name: "Account details" })).toBeVisible();
    expect(await counts(id)).toEqual(before);
  });

  test("deleting needs the password and a tick, refuses a wrong password, and then removes the account and its data", async ({ session }) => {
    const [msme, institution] = [msmeAccount(31), institutionAccount(31)];
    const [msmePage, institutionPage] = [await session(), await session()];
    await registerMsme(msmePage, msme, { income: true });
    await registerInstitution(institutionPage, institution);
    await seedCashFlow(msme.email);
    await connect(institutionPage, msmePage, msme);
    const [id, institutionId] = [await userId(msme.email), await userId(institution.email)];
    const bystander = await rows("SELECT count(*)::int AS n FROM ph_ucrs.users WHERE id = $1", [institutionId]);
    expect(bystander).toBe(1);
    expect(await counts(id)).toMatchObject({ users: 1, msmes: 1, transactions: 60, consents: 1 });

    await msmePage.goto("/account/settings");
    await msmePage.getByRole("button", { name: "Delete account" }).click();
    const dialog = msmePage.getByRole("dialog", { name: "Delete your account?" });
    const submit = dialog.getByRole("button", { name: "Delete my account" });

    // Nothing is sent without the password and the tick.
    await expect(dialog.getByLabel("Password")).toHaveJSProperty("validity.valueMissing", true);
    await expect(dialog.getByRole("checkbox")).toHaveJSProperty("validity.valueMissing", true);
    await submit.click();
    await expect(dialog).toBeVisible();
    expect((await counts(id)).users).toBe(1);

    // A wrong password is refused with a clear message and changes nothing.
    await dialog.getByLabel("Password").fill("not-the-password-1");
    await dialog.getByRole("checkbox").check();
    await submit.click();
    await expect(dialog.locator('p[role="alert"]')).toHaveText("That password is incorrect.");
    expect((await counts(id)).users).toBe(1);
    await msmePage.reload();
    await expect(msmePage.getByRole("heading", { name: "Account details" })).toBeVisible();

    // The right password deletes everything, and the visitor lands on the home page.
    await msmePage.getByRole("button", { name: "Delete account" }).click();
    await dialog.getByLabel("Password").fill(PASSWORD);
    await dialog.getByRole("checkbox").check();
    await dialog.getByRole("button", { name: "Delete my account" }).click();
    await msmePage.waitForURL("**/");
    expect(await counts(id)).toEqual({ users: 0, msmes: 0, transactions: 0, consents: 0, sessions: 0 });

    // The old session no longer opens anything, and the old password no longer logs in.
    for (const path of ["/account", "/account/settings", "/account/records"]) {
      await msmePage.goto(path);
      await expect(msmePage, path).toHaveURL(/\/login/);
    }
    await logIn(msmePage, msme);
    await expect(msmePage.locator('p[role="alert"]')).toHaveText("That email or password is incorrect.");
    // The institution lost access, and its own account is untouched.
    await institutionPage.goto(`/account/business/${id}`);
    await expect(institutionPage.getByRole("heading", { name: "You don't have access to this business" })).toBeVisible();
    await institutionPage.goto("/account");
    await expect(institutionPage.getByRole("heading", { name: new RegExp(`Welcome, ${institution.name}|Businesses`) })).toBeVisible();
    expect((await counts(institutionId)).users).toBe(1);
    // The same number can be registered again by someone new.
    const fresh = await session();
    await registerMsme(fresh, { ...msme, email: msme.email.replace("@", "b@") });
  });

  test("deleting an institution keeps its records with the business and closes its open disputes", async ({ session }) => {
    const [msme, institution] = [msmeAccount(32), institutionAccount(32)];
    const [msmePage, institutionPage] = [await session(), await session()];
    await registerMsme(msmePage, msme);
    await registerInstitution(institutionPage, institution);
    await connect(institutionPage, msmePage, msme);
    const [msmeId, institutionId] = [await userId(msme.email), await userId(institution.email)];
    const tx = `qa-tx-${randomUUID()}`;
    await sql(
      `INSERT INTO ph_ucrs.transactions (id, msme_id, institution_id, institution_name, source, transaction_date, type, amount, note, reference_no, verification)
       VALUES ($1, $2, $3, $4, 'institution', date '2026-11-01', 'sales', 700, 'QA kept record', 'QA-K1', 'disputed')`,
      [tx, msmeId, institutionId, institution.name],
    );
    await sql(
      `INSERT INTO ph_ucrs.disputes (id, record_type, record_id, msme_id, institution_id, institution_name, opened_by, reason)
       VALUES ($1, 'transaction', $2, $3, $4, $5, 'msme', 'QA reason')`,
      [`qa-d-${randomUUID()}`, tx, msmeId, institutionId, institution.name],
    );

    await institutionPage.goto("/account/settings");
    // Institutions don't get the sharing choices, and their window describes what happens to their records.
    await expect(institutionPage.getByRole("heading", { name: "Information you share" })).toHaveCount(0);
    await institutionPage.getByRole("button", { name: "Delete account" }).click();
    const dialog = institutionPage.getByRole("dialog", { name: "Delete your account?" });
    await expect(dialog).toContainText("Records you submitted stay with each business");
    await expect(dialog).toContainText("Your open disputes are closed");
    await dialog.getByLabel("Password").fill(PASSWORD);
    await dialog.getByRole("checkbox").check();
    await dialog.getByRole("button", { name: "Delete my account" }).click();
    await institutionPage.waitForURL("**/");

    expect(await rows("SELECT count(*)::int AS n FROM ph_ucrs.users WHERE id = $1", [institutionId])).toBe(0);
    const kept = (await sql("SELECT institution_id, institution_name FROM ph_ucrs.transactions WHERE id = $1", [tx]))[0];
    expect(kept.institution_id).toBeNull();
    expect(kept.institution_name).toBe(institution.name);
    const dispute = (await sql("SELECT status, resolution_note FROM ph_ucrs.disputes WHERE record_id = $1", [tx]))[0];
    expect(dispute.status).toBe("closed");
    expect(dispute.resolution_note).toContain("deleted its account");
    // The business is still there and still sees the record.
    await msmePage.goto("/account/records");
    await expect(msmePage.getByRole("row", { name: /QA kept record/ })).toBeVisible();
    await expect(msmePage.locator("main")).toContainText(institution.name);
  });
});
