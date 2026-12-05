import { expect, test as base } from "@playwright/test";
import { sql } from "./db.mjs";

export { expect };
export const RUN = process.env.QA_RUN;
// A made-up password for made-up accounts. Nothing here is real.
export const PASSWORD = "QaTest-Pass-12345";
// Must match VERSION in components/privacy-gate.js. The privacy test checks that the real gate saves this same value.
export const PRIVACY_KEY = ["ph-ucrs-privacy-agreed", "2026-12-04-consent"];

export const msmeAccount = (n) => ({
  role: "msme",
  email: `qa-${RUN}-m${n}@example.com`,
  idNumber: `QA${RUN}M${n}`,
  business: `QA Store ${n}`,
  owner: `QA Owner ${n}`,
});
export const institutionAccount = (n) => ({
  role: "institution",
  email: `qa-${RUN}-i${n}@example.com`,
  regNo: `QA${RUN}I${n}`,
  name: `QA Lender ${n}`,
});

const BENIGN = [/ERR_ABORTED/];

// Collects anything that looks wrong in the browser. A test fails if this isn't empty, unless it sets allow.
export function monitor(page, problems) {
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console error: ${message.text()}`);
  });
  page.on("pageerror", (error) => problems.push(`page error: ${error.message}`));
  page.on("response", (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.request().method()} ${response.url()}`);
  });
  page.on("requestfailed", (request) => {
    const reason = request.failure()?.errorText ?? "";
    if (!BENIGN.some((pattern) => pattern.test(reason))) problems.push(`request failed: ${request.url()} ${reason}`);
  });
}

// The site limits attempts for each visitor address. Giving every browser window its own address keeps tests from using up each other's share.
let nextAddress = Math.floor(Math.random() * 60000) + 1000;
const freshAddress = () => `10.${(nextAddress >> 16) & 255}.${(nextAddress >> 8) & 255}.${nextAddress++ & 255}`;

export const test = base.extend({
  problems: async ({}, use) => {
    const problems = [];
    await use(problems);
    if (!problems.allow) expect(problems, "browser console errors or failed requests").toEqual([]);
  },
  // Opens a separate browser window, so an MSME and an institution can be logged in at once.
  session: async ({ browser, problems }, use) => {
    const contexts = [];
    await use(async ({ gate = false, ...options } = {}) => {
      const context = await browser.newContext({ baseURL: "http://localhost:3105", viewport: { width: 1440, height: 900 }, extraHTTPHeaders: { "x-forwarded-for": freshAddress() }, ...options });
      if (!gate) await context.addInitScript(([key, value]) => localStorage.setItem(key, value), PRIVACY_KEY);
      const page = await context.newPage();
      monitor(page, problems);
      contexts.push(context);
      return page;
    });
    for (const context of contexts) await context.close();
  },
});

export const userId = async (email) => (await sql("SELECT id FROM ph_ucrs.users WHERE email = $1", [email]))[0]?.id;

const SHARE_LABELS = { income: /^Income/, expenses: /^Expenses/, loans: /^Loan receipts/ };

export async function registerMsme(page, account, share = {}, { expectOk = true } = {}) {
  await page.goto("/register");
  const window = page.getByRole("dialog", { name: "Information you share" });
  await expect(window).toBeVisible();
  for (const [key, label] of Object.entries(SHARE_LABELS)) if (share[key]) await window.getByRole("checkbox", { name: label }).check();
  await window.getByRole("button", { name: "Continue" }).click();
  await expect(window).toBeHidden();
  await page.getByLabel("Business name").fill(account.business);
  await page.getByLabel("Owner name").fill(account.owner);
  await page.getByLabel("Business ID").selectOption("dti");
  await page.getByLabel("Registration or permit number").fill(account.idNumber);
  await page.getByLabel("Industry").selectOption("retail");
  await page.getByLabel("Business size").selectOption("micro");
  await page.getByLabel("Years in business").fill("3");
  await page.getByLabel("Email address").fill(account.email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("checkbox", { name: /privacy notice/ }).check();
  await page.getByRole("button", { name: "Create account" }).click();
  if (expectOk) await page.waitForURL("**/account");
}

export async function registerInstitution(page, account) {
  await page.goto("/register?as=institution");
  await page.getByLabel("Institution name").fill(account.name);
  await page.getByLabel("Institution type").selectOption("digital_lender");
  await page.getByLabel("Registration number").fill(account.regNo);
  await page.getByLabel("Email address").fill(account.email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("checkbox", { name: /privacy notice/ }).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/account");
}

export async function logIn(page, account, password = PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(account.email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

export async function logOut(page) {
  await page.getByRole("button", { name: "Log out" }).first().click();
  await page.waitForURL("**/login");
}

// Gives the business an approved consent with the chosen categories, by going through the real screens.
export async function connect(institutionPage, msmePage, msme) {
  await institutionPage.goto("/account");
  await institutionPage.getByLabel("DTI registration or business permit number").fill(msme.idNumber);
  await institutionPage.getByRole("button", { name: "Request access" }).click();
  await expect(institutionPage.getByText("Request sent.")).toBeVisible();
  await msmePage.goto("/account/access");
  msmePage.once("dialog", (dialog) => dialog.accept());
  await msmePage.getByRole("button", { name: /^Approve/ }).click();
  await expect(msmePage.getByText(/Sees:/)).toBeVisible();
}

// Six months of steady sales and expenses, so a score can be worked out. Made-up numbers.
export async function seedCashFlow(email) {
  const id = await userId(email);
  await sql(
    `INSERT INTO ph_ucrs.transactions (id, msme_id, institution_id, institution_name, source, transaction_date, type, amount, note, reference_no, verification)
     SELECT 'qa-' || $1 || '-' || mo || '-' || n || '-' || ty, $1, NULL, '', 'self',
            (to_char(date '2026-05-01' + (mo || ' months')::interval, 'YYYY-MM') || '-0' || n)::date,
            ty, CASE WHEN ty = 'sales' THEN 20000 ELSE 12000 END, 'QA ' || ty, '', 'self_reported'
     FROM generate_series(0, 5) mo, generate_series(1, 5) n, (VALUES ('sales'), ('inventory')) v(ty)`,
    [id],
  );
}

export const pageText = (page) => page.locator("main").innerText();
