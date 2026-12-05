import { randomUUID } from "node:crypto";
import { sql } from "./db.mjs";
import { expect, institutionAccount, msmeAccount, registerInstitution, registerMsme, seedCashFlow, test, userId } from "./helpers.mjs";

const WIDTHS = [1440, 1280, 1024, 768, 390, 360];
const HEIGHT = 800;

// Looks at the page the way a visitor would: sideways scrolling, controls outside the screen, and tiny controls.
async function inspect(page) {
  return page.evaluate(() => {
    const issues = [];
    const doc = document.documentElement;
    if (doc.scrollWidth - doc.clientWidth > 1) issues.push(`page scrolls sideways by ${doc.scrollWidth - doc.clientWidth}px`);
    const inScroller = (el) => {
      for (let p = el.parentElement; p; p = p.parentElement) {
        const o = getComputedStyle(p).overflowX;
        if ((o === "auto" || o === "scroll") && p.scrollWidth > p.clientWidth) return true;
      }
      return false;
    };
    const visible = (el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none" && !el.closest("dialog:not([open])") && !el.closest("[aria-hidden='true']");
    };
    for (const el of document.querySelectorAll("button, input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea, [class*='btn-']")) {
      if (!visible(el) || el.closest("details:not([open]) > :not(summary)")) continue;
      const r = el.getBoundingClientRect();
      if (r.right > innerWidth + 1 && !inScroller(el)) issues.push(`${el.tagName.toLowerCase()} "${(el.textContent || el.name || "").trim().slice(0, 30)}" runs past the right edge`);
      if (r.left < -1 && !inScroller(el)) issues.push(`${el.tagName.toLowerCase()} "${(el.textContent || el.name || "").trim().slice(0, 30)}" starts left of the screen`);
      if (r.height < 28 && !el.closest("summary")) issues.push(`${el.tagName.toLowerCase()} "${(el.textContent || el.name || "").trim().slice(0, 30)}" is only ${Math.round(r.height)}px tall`);
    }
    for (const el of document.querySelectorAll("h1, h2, h3, p, li, td, th, label")) {
      if (!visible(el) || inScroller(el)) continue;
      if (el.scrollWidth - el.clientWidth > 2 && getComputedStyle(el).overflowX !== "visible") issues.push(`text in <${el.tagName.toLowerCase()}> is cut off: "${el.textContent.trim().slice(0, 30)}"`);
      const r = el.getBoundingClientRect();
      if (r.right > innerWidth + 1) issues.push(`<${el.tagName.toLowerCase()}> "${el.textContent.trim().slice(0, 30)}" runs past the right edge`);
    }
    return [...new Set(issues)];
  });
}

async function settle(page) {
  await page.waitForLoadState("load");
  await expect(page.locator("main h1, main h2").first()).toBeVisible();
  await expect(page.getByText("Loading", { exact: true })).toHaveCount(0);
  await page.waitForTimeout(700); // lets entrance animations finish
}

async function seedLoan(msmeEmail, institutionEmail) {
  const [msme, institution] = [await userId(msmeEmail), await userId(institutionEmail)];
  const loan = `qa-loan-${randomUUID()}`;
  await sql(
    `INSERT INTO ph_ucrs.loans (id, msme_id, institution_id, lender_name, source, reference_no, principal, purpose, date_released, verification)
     VALUES ($1, $2, $3, 'QA Lender', 'institution', 'QA-R1', 51234, 'QA purpose', date '2026-01-10', 'institution_reported')`,
    [loan, msme, institution],
  );
  for (const [i, [due, status]] of [["2026-08-10", "paid_on_time"], ["2026-09-10", "missed"], ["2026-12-20", "pending"]].entries()) {
    await sql(
      `INSERT INTO ph_ucrs.repayments (id, loan_id, due_date, amount_due, payment_status, paid_on, amount_paid, verification)
       VALUES ($1, $2, $3, 5000, $4, CASE WHEN $4 = 'paid_on_time' THEN $3::date END, CASE WHEN $4 = 'paid_on_time' THEN 5000 END, 'institution_reported')`,
      [`${loan}-${i}`, loan, due, status],
    );
  }
}

test("every page works at 1440, 1280, 1024, 768, 390 and 360 pixels wide", async ({ session }) => {
  test.setTimeout(600_000);
  const [msme, institution] = [msmeAccount(70), institutionAccount(70)];
  const [m, i] = [await session(), await session()];
  await registerMsme(m, msme, { income: true, expenses: true, loans: true });
  await registerInstitution(i, institution);
  await seedCashFlow(msme.email);
  await seedLoan(msme.email, institution.email);
  await i.goto("/account");
  await i.getByLabel("DTI registration or business permit number").fill(msme.idNumber);
  await i.getByRole("button", { name: "Request access" }).click();
  await expect(i.getByText("Request sent.")).toBeVisible();
  await m.goto("/account/access");
  m.once("dialog", (dialog) => dialog.accept());
  await m.getByRole("button", { name: /^Approve/ }).click();
  await expect(m.getByText(/Sees:/)).toBeVisible();
  const business = `/account/business/${await userId(msme.email)}`;

  const visitor = await session();
  const groups = [
    [visitor, ["/", "/login", "/register", "/register?as=institution", "/privacy", "/regulator", "/msme", "/msme/transactions", "/msme/debts", "/msme/accounts", "/msme/documents", "/msme/profile", "/institution", "/institution/records"]],
    [m, ["/account", "/account/records", "/account/loans", "/account/review", "/account/profile", "/account/access", "/account/settings"]],
    [i, ["/account", "/account/disputes", "/account/settings", business, `${business}/report`, `${business}/submit`]],
  ];
  const problems = [];
  for (const width of WIDTHS) {
    for (const [page, paths] of groups) {
      await page.setViewportSize({ width, height: HEIGHT });
      for (const path of paths) {
        await page.goto(path);
        await settle(page);
        // Windows that open on their own are closed first, so the page behind can be checked.
        await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach((d) => d.close()));
        for (const issue of await inspect(page)) problems.push(`${width}px ${path}: ${issue}`);
      }
    }
    // A sample report page, found from the institution dashboard.
    await visitor.setViewportSize({ width, height: HEIGHT });
    await visitor.goto("/institution");
    await settle(visitor);
    const report = await visitor.locator('a[href^="/institution/report/"]').first().getAttribute("href");
    await visitor.goto(report);
    await settle(visitor);
    for (const issue of await inspect(visitor)) problems.push(`${width}px ${report}: ${issue}`);
  }
  expect(problems, problems.join("\n")).toEqual([]);
});

test("the popup windows fit and can be completed at every width", async ({ session }) => {
  test.setTimeout(300_000);
  const account = msmeAccount(71);
  const owner = await session();
  await registerMsme(owner, account);
  const problems = [];
  for (const width of WIDTHS) {
    const windows = [
      { name: "Data Privacy Notice", page: await session({ gate: true }), path: "/", finish: "I have read and agree" },
      { name: "Information you share", page: await session(), path: "/register", finish: "Continue" },
    ];
    for (const { name, page, path, finish } of windows) {
      await page.setViewportSize({ width, height: HEIGHT });
      await page.goto(path);
      const dialog = page.getByRole("dialog", { name });
      await expect(dialog).toBeVisible();
      await page.waitForTimeout(400);
      const box = await dialog.boundingBox();
      if (box.x < -1 || box.x + box.width > width + 1) problems.push(`${width}px "${name}" is wider than the screen (${Math.round(box.x)}..${Math.round(box.x + box.width)})`);
      if (box.height > HEIGHT + 1) problems.push(`${width}px "${name}" is taller than the screen`);
      // Its last control can be reached and used.
      const action = dialog.getByRole("button", { name: "Continue" });
      await action.scrollIntoViewIfNeeded();
      const button = await action.boundingBox();
      if (button.y + button.height > HEIGHT + 1 || button.x + button.width > width + 1) problems.push(`${width}px "${name}" Continue is off screen`);
      if (finish === "I have read and agree") await dialog.getByRole("checkbox", { name: finish }).check();
      await action.click();
      await expect(dialog).toBeHidden();
    }
    // The delete window, on the Settings page of a logged-in MSME.
    await owner.setViewportSize({ width, height: HEIGHT });
    await owner.goto("/account/settings");
    await settle(owner);
    await owner.getByRole("button", { name: "Delete account" }).click();
    const dialog = owner.getByRole("dialog", { name: "Delete your account?" });
    await expect(dialog).toBeVisible();
    await owner.waitForTimeout(400);
    const box = await dialog.boundingBox();
    if (box.x < -1 || box.x + box.width > width + 1) problems.push(`${width}px delete window is wider than the screen`);
    const keep = dialog.getByRole("button", { name: "Keep my account" });
    await keep.scrollIntoViewIfNeeded();
    const k = await keep.boundingBox();
    if (k.y + k.height > HEIGHT + 1) problems.push(`${width}px delete window's last button is off screen`);
    await keep.click();
    await expect(dialog).toBeHidden();
  }
  expect(problems, problems.join("\n")).toEqual([]);
});

test("menus can be opened and every page can be reached on a phone", async ({ session }) => {
  const account = msmeAccount(72);
  const phone = await session({ viewport: { width: 360, height: 740 } });
  await phone.goto("/");
  const menu = phone.getByRole("button", { name: "Menu" });
  await expect(menu).toBeVisible();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await menu.click();
  await expect(phone.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
  await expect(phone.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Privacy notice" })).toBeVisible();
  await phone.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Privacy notice" }).click();
  await phone.waitForURL("**/privacy");

  await registerMsme(phone, account);
  const nav = phone.getByRole("navigation", { name: "Main" });
  // The menu scrolls sideways on a phone. Every item, including the last, can still be reached and used.
  for (const name of ["Records", "Loans", "Check records", "Profile", "Access", "Settings"]) {
    await nav.getByRole("link", { name, exact: true }).scrollIntoViewIfNeeded();
    await nav.getByRole("link", { name, exact: true }).click();
    await expect(phone.locator("main h1")).toBeVisible();
  }
  await expect(phone).toHaveURL(/\/account\/settings/);
  await expect(phone.getByRole("button", { name: "Log out" }).first()).toBeVisible();
});
