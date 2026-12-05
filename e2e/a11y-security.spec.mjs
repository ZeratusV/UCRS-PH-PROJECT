import { sql } from "./db.mjs";
import { expect, institutionAccount, logIn, msmeAccount, PASSWORD, registerInstitution, registerMsme, test, userId } from "./helpers.mjs";

const focusStyle = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    const s = getComputedStyle(el);
    const visible = (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || (s.boxShadow && s.boxShadow !== "none");
    return { tag: el.tagName.toLowerCase(), text: (el.textContent || el.getAttribute("aria-label") || el.name || "").trim().slice(0, 30), visible };
  });

// Tabs through a page and reports every stop that shows no focus mark.
async function tabAudit(page, stops = 25) {
  const missing = [];
  await page.locator("body").click({ position: { x: 1, y: 1 } });
  await page.keyboard.press("Home");
  for (let n = 0; n < stops; n++) {
    await page.keyboard.press("Tab");
    const stop = await focusStyle(page);
    if (stop.tag === "body") break;
    if (!stop.visible) missing.push(`${stop.tag} "${stop.text}"`);
  }
  return missing;
}

test.describe("keyboard, focus and reduced motion", () => {
  test("every tab stop shows a focus mark on the public pages", async ({ session }) => {
    const page = await session();
    for (const path of ["/", "/login", "/register", "/privacy"]) {
      await page.goto(path);
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach((d) => d.close()));
      expect(await tabAudit(page), path).toEqual([]);
    }
  });

  test("a skip link jumps past the header on public pages", async ({ session }) => {
    const page = await session();
    await page.goto("/login");
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach((d) => d.close()));
    await page.keyboard.press("Tab");
    const first = await page.evaluate(() => document.activeElement?.textContent?.trim());
    expect(first).toMatch(/skip to main content/i);
  });

  test("the account pages have a skip link, a focus mark on every stop, and the delete window returns focus", async ({ session }) => {
    const account = msmeAccount(80);
    const page = await session();
    await registerMsme(page, account);
    for (const path of ["/account", "/account/settings", "/account/access"]) {
      await page.goto(path);
      await expect(page.locator("main h1")).toBeVisible();
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => document.activeElement.textContent.trim()), path).toMatch(/skip to main content/i);
      expect(await tabAudit(page, 30), path).toEqual([]);
    }
    // The delete window: focus moves into it, stays inside it, and goes back to the button after it closes.
    await page.goto("/account/settings");
    const trigger = page.getByRole("button", { name: "Delete account" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Delete your account?" });
    await expect(dialog).toBeVisible();
    for (let n = 0; n < 8; n++) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => Boolean(document.activeElement.closest("dialog[open]"))), `Tab ${n + 1} stays in the window`).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("the sharing checkboxes work from the keyboard, and the locked one is skipped", async ({ session }) => {
    const page = await session();
    await page.goto("/register");
    const dialog = page.getByRole("dialog", { name: "Information you share" });
    await expect(dialog).toBeVisible();
    const income = dialog.getByRole("checkbox", { name: /^Income/ });
    await income.focus();
    await page.keyboard.press("Space");
    await expect(income).toBeChecked();
    await page.keyboard.press("Space");
    await expect(income).not.toBeChecked();
    // Tab goes Income, Expenses, Loan receipts, then Continue. The locked box is skipped.
    const order = [];
    for (let n = 0; n < 3; n++) {
      await page.keyboard.press("Tab");
      order.push(await page.evaluate(() => document.activeElement.name || document.activeElement.textContent.trim()));
    }
    expect(order).toEqual(["share_expenses", "share_loans", "Continue"]);
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
  });

  test("with reduced motion, nothing animates or moves", async ({ session }) => {
    const page = await session({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach((d) => d.close()));
    const motion = await page.evaluate(() => {
      const moving = [];
      for (const el of document.querySelectorAll("*")) {
        const s = getComputedStyle(el);
        if (s.animationName !== "none" && parseFloat(s.animationDuration) > 0) moving.push(`animation ${s.animationName} on ${el.tagName.toLowerCase()}.${String(el.className).slice(0, 30)}`);
        if (parseFloat(s.transitionDuration) > 0 && s.transitionProperty !== "none") moving.push(`transition on ${el.tagName.toLowerCase()}.${String(el.className).slice(0, 30)}`);
      }
      return [...new Set(moving)].slice(0, 10);
    });
    expect(motion).toEqual([]);
    // Content that normally fades in on scroll is still there.
    await page.mouse.wheel(0, 3000);
    await page.waitForTimeout(300);
    const hidden = await page.evaluate(() => [...document.querySelectorAll(".reveal")].filter((el) => getComputedStyle(el).opacity === "0").length);
    expect(hidden).toBe(0);
    // The phone menu opens and closes with the same setting.
    await page.setViewportSize({ width: 390, height: 800 });
    await page.getByRole("button", { name: "Menu" }).click();
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Privacy notice" })).toBeVisible();
    // The score still shows its number with no counting animation.
    const sample = await session({ reducedMotion: "reduce" });
    await sample.goto("/msme");
    await expect(sample.locator("section", { has: sample.getByRole("heading", { name: "Financial Reliability Score" }) }).first()).toContainText("76");
  });
});

test.describe("security and unsafe input", () => {
  test("names with HTML in them are shown as plain text and never run", async ({ session, problems }) => {
    const [msme, institution] = [msmeAccount(81), institutionAccount(81)];
    msme.business = `QA <img src=x onerror="window.__xss=1"><script>window.__xss=2</script>`;
    msme.owner = `QA "quoted" & <b>owner</b>`;
    const page = await session();
    let dialogs = 0;
    page.on("dialog", (dialog) => {
      dialogs++;
      dialog.dismiss();
    });
    await registerMsme(page, msme, { income: true });
    for (const path of ["/account", "/account/settings", "/account/profile"]) {
      await page.goto(path);
      await expect(page.locator("main h1")).toBeVisible();
      expect(await page.evaluate(() => window.__xss), path).toBeUndefined();
    }
    await expect(page.locator("body")).toContainText("<script>window.__xss=2</script>");
    // The institution that connects sees the same text, inert.
    const other = await session();
    other.on("dialog", (dialog) => {
      dialogs++;
      dialog.dismiss();
    });
    await registerInstitution(other, institution);
    await other.goto("/account");
    await other.getByLabel("DTI registration or business permit number").fill(msme.idNumber);
    await other.getByRole("button", { name: "Request access" }).click();
    await expect(other.getByText("Request sent.")).toBeVisible();
    await page.goto("/account/access");
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: /^Approve/ }).click();
    await expect(page.getByText(/Sees:/)).toBeVisible();
    await other.goto(`/account/business/${await userId(msme.email)}`);
    await expect(other.locator("main h1")).toContainText("<script>");
    expect(await other.evaluate(() => window.__xss)).toBeUndefined();
    expect(dialogs).toBe(0);
    problems.length = 0;
  });

  test("login treats SQL-looking input as plain text, and repeated wrong passwords are slowed down", async ({ session }) => {
    const page = await session();
    await page.goto("/login");
    for (const email of [`' OR '1'='1' --@example.com`, "x@example.com'; DROP TABLE ph_ucrs.users; --"]) {
      await page.getByLabel("Email address").fill(email);
      await page.getByLabel("Password").fill("whatever-123456");
      // Odd addresses may be stopped by the browser's own email check. Either way, nobody gets in.
      await page.getByLabel("Email address").evaluate((input) => (input.type = "text"));
      await page.getByRole("button", { name: "Log in" }).click();
      await expect(page).toHaveURL(/\/login/);
    }
    expect((await sql("SELECT count(*)::int AS n FROM ph_ucrs.users"))[0].n).toBeGreaterThan(0);

    // Too many wrong passwords for one email gets a clear message, even with the right password afterwards.
    const account = msmeAccount(82);
    const owner = await session();
    await registerMsme(owner, account);
    const attacker = await session();
    let blocked = false;
    for (let n = 0; n < 12 && !blocked; n++) {
      await logIn(attacker, account, `wrong-password-${n}-xx`);
      const alert = attacker.locator('p[role="alert"]');
      await expect(alert).not.toHaveText("");
      blocked = /Too many attempts/.test(await alert.innerText());
    }
    expect(blocked, "the 11th wrong attempt is refused with a clear message").toBe(true);
    await logIn(attacker, account);
    await expect(attacker.locator('p[role="alert"]')).toContainText("Too many attempts");
    await expect(attacker).toHaveURL(/\/login/);
  });

  test("pages never include password hashes, and the response headers protect against basic attacks", async ({ session }) => {
    const account = msmeAccount(83);
    const page = await session();
    await registerMsme(page, account);
    for (const path of ["/account", "/account/settings", "/account/profile", "/account/access"]) {
      const raw = await (await page.request.get(path)).text();
      expect(raw, path).not.toMatch(/password_hash|passwordHash|scrypt/i);
      expect(raw, path).not.toContain(PASSWORD);
    }
    const response = await page.request.get("/");
    const headers = response.headers();
    // The framework's own banner is off, and the page can't be put inside someone else's frame.
    expect(headers["x-powered-by"], "x-powered-by banner").toBeUndefined();
    expect(headers["x-frame-options"] ?? headers["content-security-policy"], "protection against framing").toBeTruthy();
    expect(headers["x-content-type-options"], "x-content-type-options").toBe("nosniff");
    expect(headers["referrer-policy"], "referrer-policy").toBeTruthy();
  });
});
