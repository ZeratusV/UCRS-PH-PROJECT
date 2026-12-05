import { expect, PRIVACY_KEY, test } from "./helpers.mjs";

test.describe("public pages and the privacy window", () => {
  test("the landing page loads, and every internal link and section anchor works", async ({ session }) => {
    const page = await session();
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Credit readiness for Philippine MSMEs");
    const hrefs = await page.locator("a[href]").evaluateAll((links) => [...new Set(links.map((a) => a.getAttribute("href")))]);
    const pages = hrefs.filter((href) => href.startsWith("/") && !href.startsWith("//")).map((href) => href.split("#")[0] || "/");
    for (const href of new Set(pages)) {
      const response = await page.request.get(href);
      expect(response.status(), `link ${href}`).toBeLessThan(400);
    }
    for (const id of hrefs.filter((href) => href.startsWith("/#")).map((href) => href.slice(2))) {
      await expect(page.locator(`#${id}`), `anchor #${id}`).toHaveCount(1);
    }
  });

  test("the credit score section is on the landing page only, and the nav reaches it on desktop and phone", async ({ session }) => {
    const heading = (page) => page.getByRole("heading", { name: "Understanding your credit score" });
    const page = await session();
    await page.goto("/");
    const section = page.locator("#credit-tips");
    const cards = section.getByRole("listitem");
    await expect(cards).toHaveCount(5);
    for (const [i, name] of ["Payment history", "Credit utilization", "Length of credit history", "Types of credit", "Recent credit inquiries"].entries()) {
      await expect(cards.nth(i).getByRole("heading")).toHaveText(name);
    }
    // The earlier tips are gone, not shown alongside.
    await expect(page.getByText(/Pay on time|Keep your loan records|Build a good credit record/)).toHaveCount(0);
    await expect(section).toContainText("300 to 850");
    await expect(section).toContainText("0 to 100");
    await expect(section.getByRole("link")).toHaveCount(0);
    // The sections around it are still there.
    for (const name of ["What you can do in CreditReady", "Key rules", "How CreditReady works", "Try the sample accounts"]) {
      await expect(page.getByRole("heading", { name, level: 2 })).toBeVisible();
    }
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Credit scores" }).click();
    await expect(heading(page)).toBeInViewport();

    const phone = await session({ viewport: { width: 390, height: 800 } });
    await phone.goto("/");
    await phone.getByRole("button", { name: "Menu" }).click();
    await phone.locator("#site-menu").getByRole("link", { name: "Credit scores" }).click();
    await expect(heading(phone)).toBeInViewport();

    for (const path of ["/msme", "/institution", "/regulator"]) {
      await page.goto(path);
      await expect(heading(page), path).toHaveCount(0);
    }
  });

  test("every page is branded CreditReady and the old PH-UCRS name is gone", async ({ session }) => {
    const page = await session();
    for (const path of ["/", "/login", "/register", "/privacy", "/regulator", "/msme", "/msme/profile", "/institution"]) {
      await page.goto(path);
      await expect(page, path).toHaveTitle(/CreditReady/);
      await expect(page.getByRole("link", { name: "CreditReady home" }).first(), path).toBeVisible();
      const text = await page.locator("body").innerText();
      expect(text, path).not.toMatch(/PH-?UCRS|Universal Credit Record/i);
    }
  });

  test("the privacy window shows first, can't be skipped, and is remembered once agreed", async ({ session }) => {
    const page = await session({ gate: true });
    await page.goto("/");
    const gate = page.getByRole("dialog", { name: "Data Privacy Notice" });
    await expect(gate).toBeVisible();

    // Continue does nothing until the box is ticked.
    await gate.getByRole("button", { name: "Continue" }).click();
    await expect(gate).toBeVisible();
    // Escape doesn't close it.
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect(gate).toBeVisible();

    await gate.getByRole("checkbox", { name: "I have read and agree" }).check();
    await gate.getByRole("button", { name: "Continue" }).click();
    await expect(gate).toBeHidden();
    expect(await page.evaluate((key) => localStorage.getItem(key), PRIVACY_KEY[0])).toBe(PRIVACY_KEY[1]);

    await page.reload();
    await expect(gate).toBeHidden();
  });

  test("the full privacy notice can be read without the window blocking it", async ({ session }) => {
    const page = await session({ gate: true });
    await page.goto("/");
    await page.getByRole("link", { name: "Read the full privacy notice" }).click();
    await page.waitForURL("**/privacy");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    const text = await page.locator("main").innerText();
    expect(text).toContain("18 months");
    expect(text).not.toMatch(/two years|2 years/i);
    expect(text).toMatch(/Last updated/);
  });

  test("the login page offers registration and every sample account", async ({ session }) => {
    const page = await session();
    await page.goto("/login");
    await expect(page.getByRole("main").getByRole("link", { name: "Create an account" })).toHaveAttribute("href", "/register");
    for (const name of ["Dela Cruz General Merchandise", "JuanHand", "Aling Rosa's Carinderia", "Dalisay Rural Bank"]) {
      await expect(page.getByRole("heading", { name })).toBeVisible();
    }
    await expect(page.getByRole("link", { name: "Open the regulator view" })).toHaveAttribute("href", "/regulator");
  });

  test("an unknown page shows a not-found page", async ({ session, problems }) => {
    problems.allow = true;
    const page = await session();
    const response = await page.goto("/this-page-does-not-exist");
    expect(response.status()).toBe(404);
  });
});
