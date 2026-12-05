import { counts } from "./db.mjs";
import { sql } from "./db.mjs";
import { expect, institutionAccount, logIn, logOut, msmeAccount, PASSWORD, registerInstitution, registerMsme, test, userId } from "./helpers.mjs";

const disclosure = async (email) => (await sql("SELECT m.disclosure FROM ph_ucrs.msmes m JOIN ph_ucrs.users u ON u.id = m.user_id WHERE u.email = $1", [email]))[0]?.disclosure;

test.describe("registration, the privacy window, and the sharing window", () => {
  test("after agreeing to the privacy notice, the sharing window opens next, with debt repayment locked", async ({ session }) => {
    const page = await session({ gate: true });
    await page.goto("/register");
    const gate = page.getByRole("dialog", { name: "Data Privacy Notice" });
    const sharing = page.getByRole("dialog", { name: "Information you share" });
    await expect(gate).toBeVisible();
    await expect(sharing).toBeHidden();

    await gate.getByRole("checkbox", { name: "I have read and agree" }).check();
    await gate.getByRole("button", { name: "Continue" }).click();
    await expect(gate).toBeHidden();
    await expect(sharing).toBeVisible();

    const repayments = sharing.getByRole("checkbox", { name: /^Debt repayment/ });
    await expect(repayments).toBeChecked();
    await expect(repayments).toBeDisabled();
    await repayments.click({ force: true }).catch(() => {});
    await expect(repayments).toBeChecked();
    for (const name of [/^Income/, /^Expenses/, /^Loan receipts/]) {
      const box = sharing.getByRole("checkbox", { name });
      await expect(box).not.toBeChecked();
      await box.check();
      await expect(box).toBeChecked();
      await box.uncheck();
      await expect(box).not.toBeChecked();
    }
    // Escape doesn't dismiss it. Continue does.
    await page.keyboard.press("Escape");
    await expect(sharing).toBeVisible();
    await sharing.getByRole("checkbox", { name: /^Expenses/ }).check();
    await sharing.getByRole("button", { name: "Continue" }).click();
    await expect(sharing).toBeHidden();
    await expect(page.getByText("Information you share: Expenses, Debt repayment.")).toBeVisible();

    // The Change link brings it back with the choices kept.
    await page.getByRole("button", { name: "Change" }).click();
    await expect(sharing).toBeVisible();
    await expect(sharing.getByRole("checkbox", { name: /^Expenses/ })).toBeChecked();
  });

  test("a returning visitor goes straight to the sharing window on the registration page", async ({ session }) => {
    const page = await session();
    await page.goto("/register");
    await expect(page.getByRole("dialog", { name: "Information you share" })).toBeVisible();
    await expect(page.getByRole("dialog", { name: "Data Privacy Notice" })).toBeHidden();
  });

  test("institution registration has no sharing window", async ({ session }) => {
    const page = await session();
    await page.goto("/register?as=institution");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator("[name^=share_]")).toHaveCount(0);
  });

  test("an MSME's choices are saved, shown in Settings, and still there after logging out and in", async ({ session }) => {
    const account = msmeAccount(1);
    const page = await session();
    await registerMsme(page, account, { income: true, loans: true });
    expect(await disclosure(account.email)).toEqual(["income", "loans", "repayments"]);

    await page.goto("/account/settings");
    const settings = page.getByRole("region", { name: "Information you share" }).or(page.locator("section", { has: page.getByRole("heading", { name: "Information you share" }) }));
    await expect(settings.getByRole("checkbox", { name: /^Income/ })).toBeChecked();
    await expect(settings.getByRole("checkbox", { name: /^Expenses/ })).not.toBeChecked();
    await expect(settings.getByRole("checkbox", { name: /^Loan receipts/ })).toBeChecked();
    const locked = settings.getByRole("checkbox", { name: /^Debt repayment/ });
    await expect(locked).toBeChecked();
    await expect(locked).toBeDisabled();

    await logOut(page);
    await logIn(page, account);
    await page.waitForURL("**/account");
    await page.goto("/account/settings");
    await expect(settings.getByRole("checkbox", { name: /^Income/ })).toBeChecked();
    await expect(settings.getByRole("checkbox", { name: /^Loan receipts/ })).toBeChecked();
  });

  test("changing the choices in Settings saves them and the page keeps showing them", async ({ session }) => {
    const account = msmeAccount(2);
    const page = await session();
    await registerMsme(page, account);
    expect(await disclosure(account.email)).toEqual(["repayments"]);
    await page.goto("/account/settings");
    const settings = page.locator("section", { has: page.getByRole("heading", { name: "Information you share" }) });
    await settings.getByRole("checkbox", { name: /^Expenses/ }).check();
    await settings.getByRole("button", { name: "Save" }).click();
    await expect(settings.getByText("Saved.")).toBeVisible();
    await expect(settings.getByRole("checkbox", { name: /^Expenses/ })).toBeChecked();
    await expect.poll(() => disclosure(account.email)).toEqual(["expenses", "repayments"]);
    await settings.getByRole("checkbox", { name: /^Expenses/ }).uncheck();
    await settings.getByRole("button", { name: "Save" }).click();
    await expect(settings.getByRole("checkbox", { name: /^Expenses/ })).not.toBeChecked();
    await expect.poll(() => disclosure(account.email)).toEqual(["repayments"]);
  });

  test("the server adds debt repayment even if a form leaves it out", async ({ session }) => {
    // The disabled box isn't sent by browsers, so every normal registration already relies on this.
    const account = msmeAccount(3);
    const page = await session();
    await registerMsme(page, account, { expenses: true });
    expect(await disclosure(account.email)).toContain("repayments");
  });

  test("registration refuses bad input with a clear message and creates nothing", async ({ session }) => {
    const page = await session();
    const before = await counts();
    await page.goto("/register");
    await page.getByRole("dialog", { name: "Information you share" }).getByRole("button", { name: "Continue" }).click();
    const fill = async (changes) => {
      const values = {
        "Business name": "QA Bad Input",
        "Owner name": "QA Owner",
        "Registration or permit number": `QA${Date.now()}`.slice(0, 20),
        "Years in business": "2",
        "Email address": `qa-${process.env.QA_RUN}-bad@example.com`,
        Password: PASSWORD,
        ...changes,
      };
      for (const [label, value] of Object.entries(values)) await page.getByLabel(label).fill(value);
      await page.getByLabel("Business ID").selectOption("dti");
      await page.getByLabel("Industry").selectOption("retail");
      await page.getByLabel("Business size").selectOption("micro");
      await page.getByRole("checkbox", { name: /privacy notice/ }).check();
      await page.getByRole("button", { name: "Create account" }).click();
    };
    await fill({ "Registration or permit number": "AB" });
    await expect(page.locator('p[role="alert"]')).toContainText("4 to 40 letters, numbers, hyphens or slashes");
    // What was typed is kept, and so are the sharing choices.
    await expect(page.getByLabel("Business name")).toHaveValue("QA Bad Input");
    await expect(page.getByText("Information you share: Debt repayment.")).toBeVisible();

    await fill({ "Years in business": "-5" });
    // The browser's own check blocks a negative number, so nothing is sent.
    await expect(page.getByLabel("Years in business")).toHaveJSProperty("validity.rangeUnderflow", true);

    await fill({ "Registration or permit number": "QA/OK-1234", "Email address": "not-an-email", Password: PASSWORD });
    await expect(page).toHaveURL(/\/register/);
    const short = page.getByLabel("Password");
    await short.fill("short");
    await expect(short).toHaveJSProperty("validity.tooShort", true);
    expect((await counts()).users).toBe(before.users);
  });

  test("a duplicate email or permit number gets a clear message, and a double click makes one account", async ({ session }) => {
    const account = msmeAccount(4);
    const page = await session();
    // Double-clicking Create account must not create two accounts.
    await page.goto("/register");
    await page.getByRole("dialog", { name: "Information you share" }).getByRole("button", { name: "Continue" }).click();
    await page.getByLabel("Business name").fill(account.business);
    await page.getByLabel("Owner name").fill(account.owner);
    await page.getByLabel("Business ID").selectOption("dti");
    await page.getByLabel("Registration or permit number").fill(account.idNumber);
    await page.getByLabel("Industry").selectOption("retail");
    await page.getByLabel("Business size").selectOption("micro");
    await page.getByLabel("Years in business").fill("1");
    await page.getByLabel("Email address").fill(account.email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("checkbox", { name: /privacy notice/ }).check();
    await page.getByRole("button", { name: "Create account" }).dblclick();
    await page.waitForURL("**/account");
    const rows = await sql("SELECT count(*)::int AS n FROM ph_ucrs.users WHERE email = $1", [account.email]);
    expect(rows[0].n).toBe(1);

    // A second person using the same email.
    const other = await session();
    await other.goto("/register");
    await other.getByRole("dialog", { name: "Information you share" }).getByRole("button", { name: "Continue" }).click();
    await other.getByLabel("Business name").fill("QA Other");
    await other.getByLabel("Owner name").fill("QA Other Owner");
    await other.getByLabel("Business ID").selectOption("dti");
    await other.getByLabel("Registration or permit number").fill(`QA${process.env.QA_RUN}ZZ4`);
    await other.getByLabel("Industry").selectOption("retail");
    await other.getByLabel("Business size").selectOption("micro");
    await other.getByLabel("Years in business").fill("1");
    await other.getByLabel("Email address").fill(account.email);
    await other.getByLabel("Password").fill(PASSWORD);
    await other.getByRole("checkbox", { name: /privacy notice/ }).check();
    await other.getByRole("button", { name: "Create account" }).click();
    await expect(other.locator('p[role="alert"]')).toContainText("already has an account");
    // Same permit number, new email.
    // Waits for the form to finish restoring what was typed, as a person would before typing again.
    await expect(other.getByLabel("Email address")).toHaveValue(account.email);
    await other.getByLabel("Email address").fill(`qa-${process.env.QA_RUN}-m4b@example.com`);
    await other.getByLabel("Registration or permit number").fill(account.idNumber);
    // The password is never kept after an error, so it has to be typed again.
    await expect(other.getByLabel("Password")).toHaveValue("");
    // The privacy agreement given a moment ago is kept too.
    await expect(other.getByRole("checkbox", { name: /privacy notice/ })).toBeChecked();
    await other.getByLabel("Password").fill(PASSWORD);
    await other.getByRole("button", { name: "Create account" }).click();
    await expect(other.locator('p[role="alert"]')).toContainText("registration or permit number already has an account");
  });

  test("an institution can register, and logging in with a wrong password is refused clearly", async ({ session }) => {
    const account = institutionAccount(1);
    const page = await session();
    await registerInstitution(page, account);
    await expect(page.getByRole("heading", { name: /Welcome, QA Lender 1/ })).toBeVisible();
    await logOut(page);

    await logIn(page, account, "wrong-password-123");
    await expect(page.locator('p[role="alert"]')).toHaveText("That email or password is incorrect.");
    await expect(page).toHaveURL(/\/login/);
    // The message doesn't reveal whether the email exists.
    await logIn(page, { email: "qa-nobody@example.com" }, "wrong-password-123");
    await expect(page.locator('p[role="alert"]')).toHaveText("That email or password is incorrect.");
    await logIn(page, account);
    await page.waitForURL("**/account");
  });
});

test.describe("sessions and who can open what", () => {
  test("pages that need an account send visitors to the login page", async ({ session }) => {
    const page = await session();
    for (const path of ["/account", "/account/settings", "/account/access", "/account/records", "/account/loans", "/account/profile", "/account/review", "/account/disputes"]) {
      await page.goto(path);
      await expect(page, path).toHaveURL(/\/login/);
    }
  });

  test("an MSME and an institution can't open each other's pages, and logging out ends the session", async ({ session }) => {
    const msme = msmeAccount(5);
    const institution = institutionAccount(2);
    const msmePage = await session();
    const institutionPage = await session();
    await registerMsme(msmePage, msme);
    await registerInstitution(institutionPage, institution);

    // Pages for the other role send the visitor back to their own dashboard.
    for (const path of ["/account/business/anything", "/account/disputes"]) {
      await msmePage.goto(path);
      await expect(msmePage, path).toHaveURL(/\/account$/);
    }
    for (const path of ["/account/access", "/account/records", "/account/loans", "/account/review", "/account/profile"]) {
      await institutionPage.goto(path);
      await expect(institutionPage, path).toHaveURL(/\/account$/);
    }

    await logOut(msmePage);
    await msmePage.goto("/account/settings");
    await expect(msmePage).toHaveURL(/\/login/);
    // The session was removed from the database, not just from the browser.
    const id = await userId(msme.email);
    expect((await sql("SELECT count(*)::int AS n FROM ph_ucrs.sessions WHERE user_id = $1", [id]))[0].n).toBe(0);
  });

  test("the session cookie can't be read by page scripts", async ({ session }) => {
    const account = msmeAccount(6);
    const page = await session();
    await registerMsme(page, account);
    const cookie = (await page.context().cookies()).find((c) => c.name === "ph_ucrs_session");
    expect(cookie.httpOnly).toBe(true);
    expect(cookie.sameSite).toBe("Lax");
    expect(await page.evaluate(() => document.cookie)).not.toContain("ph_ucrs_session");
  });
});
