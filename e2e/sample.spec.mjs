import { counts } from "./db.mjs";
import { expect, msmeAccount, institutionAccount, registerInstitution, registerMsme, test, userId } from "./helpers.mjs";

const scoreOf = async (page) => {
  const card = page.locator("section", { has: page.getByRole("heading", { name: "Financial Reliability Score" }) }).first();
  await expect(card).toContainText("/100");
  return Number((await card.innerText()).match(/(\d+)\s*\/100/)[1]);
};
const badges = (page) => page.getByText("SAMPLE", { exact: true }).locator("visible=true");

test.describe("sample accounts", () => {
  test("the original dispute demonstration still works: dispute, correction, and the score going from 76 to 82", async ({ session }) => {
    const page = await session();
    const posts = [];
    page.on("request", (request) => request.method() === "POST" && posts.push(request.url()));
    const before = await counts();

    await page.goto("/login");
    await page.getByRole("link", { name: "Continue as the MSME" }).first().click();
    await page.waitForURL("**/msme");
    await expect(page.locator("body")).toContainText("Juan Dela Cruz");
    expect(await scoreOf(page)).toBe(76);
    await expect(page.getByText("₱47,000").first()).toBeVisible();

    // Dispute the missed payment.
    await page.getByRole("link", { name: "Debts and loans" }).first().click();
    await page.waitForURL("**/msme/debts");
    await page.getByRole("button", { name: /^Dispute record/ }).first().click();
    const dispute = page.getByRole("dialog", { name: "Dispute this record" });
    // A blank reason is not accepted.
    await dispute.getByLabel(/What is wrong/).fill("   ");
    await dispute.getByRole("button", { name: "Send dispute" }).click();
    await expect(dispute).toBeVisible();
    await dispute.getByLabel(/What is wrong/).fill("I paid this on November 14.");
    await dispute.getByRole("button", { name: "Send dispute" }).click();
    await expect(dispute).toBeHidden();
    await expect(page.getByRole("button", { name: /^View dispute/ }).first()).toBeVisible();

    // The institution corrects it.
    await page.getByRole("link", { name: "Switch to institution" }).click();
    await page.waitForURL("**/institution");
    await page.getByRole("link", { name: "Record review" }).first().click();
    await page.getByRole("button", { name: /^Review dispute/ }).first().click();
    const review = page.getByRole("dialog", { name: "Review this dispute" });
    await expect(review).toContainText("I paid this on November 14.");
    await review.getByLabel(/The payment was made/).check();
    await review.getByRole("button", { name: "Save decision" }).click();
    await expect(review).toBeHidden();

    // Back on the MSME side, the score has risen.
    await page.getByRole("link", { name: "Switch to MSME" }).click();
    await page.waitForURL("**/msme");
    expect(await scoreOf(page)).toBe(82);
    await expect(page.getByText("₱42,000").first()).toBeVisible();
    expect(posts, "sample pages never send data to the server").toEqual([]);
    expect(await counts()).toEqual(before);

    // Changes live only in this tab, so a reload starts the demonstration again.
    await page.reload();
    expect(await scoreOf(page)).toBe(76);
  });

  test("keeping a disputed record needs a note, and the MSME can read it", async ({ session }) => {
    const page = await session();
    await page.goto("/login");
    await page.getByRole("link", { name: "Continue as the MSME" }).first().click();
    await page.getByRole("link", { name: "Debts and loans" }).first().click();
    await page.getByRole("button", { name: /^Dispute record/ }).first().click();
    await page.getByRole("dialog", { name: "Dispute this record" }).getByLabel(/What is wrong/).fill("QA sample dispute");
    await page.getByRole("dialog", { name: "Dispute this record" }).getByRole("button", { name: "Send dispute" }).click();
    await page.getByRole("link", { name: "Switch to institution" }).click();
    await page.getByRole("link", { name: "Record review" }).first().click();
    await page.getByRole("button", { name: /^Review dispute/ }).first().click();
    const review = page.getByRole("dialog", { name: "Review this dispute" });
    await review.getByLabel(/The record is right/).check();
    // Keeping the record without a note is refused.
    await review.getByRole("button", { name: "Save decision" }).click();
    await expect(review).toBeVisible();
    await review.getByLabel(/^Note to the MSME/).fill("QA: our records show a missed payment.");
    await review.getByRole("button", { name: "Save decision" }).click();
    await expect(review).toBeHidden();
    await page.getByRole("link", { name: "Switch to MSME" }).click();
    await page.getByRole("link", { name: "Debts and loans" }).first().click();
    await page.getByRole("button", { name: /^View dispute/ }).first().click();
    await expect(page.getByRole("dialog", { name: "Dispute details" })).toContainText("QA: our records show a missed payment.");
  });

  test("the cash-based business scenario: unable to verify needs a reason, which the business can read", async ({ session }) => {
    const page = await session();
    await page.goto("/login");
    await page.getByRole("link", { name: "Continue as the institution" }).nth(1).click();
    await page.waitForURL("**/institution");
    await expect(page.getByRole("heading", { name: /Dalisay Rural Bank|Connected MSMEs/ }).first()).toBeVisible();
    await page.getByRole("link", { name: "Record review" }).first().click();
    await expect(page.getByText("Submitted for verification")).toBeVisible();
    await page.getByRole("button", { name: /^Unable to verify/ }).first().click();
    const dialog = page.getByRole("dialog", { name: "Unable to verify these records" });
    await dialog.getByLabel(/Why can't you verify them/).fill("   ");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog).toBeVisible();
    await dialog.getByLabel(/Why can't you verify them/).fill("QA: the sales book was not available.");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText(/Unable to verify, .*QA: the sales book was not available\./)).toBeVisible();
    // The decision is final: the buttons are gone.
    await expect(page.getByRole("button", { name: /^Unable to verify/ })).toHaveCount(0);

    await page.getByRole("link", { name: "Switch to MSME" }).click();
    await page.waitForURL("**/msme");
    await expect(page.getByRole("heading", { name: /Rosa/ }).first()).toBeVisible();
    await page.getByRole("link", { name: "Transaction history" }).first().click();
    await expect(page.locator("main")).toContainText("Unable to verify");
    await expect(page.locator("main")).toContainText("QA: the sales book was not available.");
  });

  test("DTI and CIC sample panels show on a sample profile, and the CIC dispute link and marks work", async ({ session }) => {
    const page = await session();
    await page.goto("/login");
    await page.getByRole("link", { name: "Continue as the MSME" }).first().click();
    await page.getByRole("link", { name: "Profile" }).first().click();
    await page.waitForURL("**/msme/profile");
    await expect(page.getByRole("heading", { name: "DTI registration" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "CIC credit information" })).toBeVisible();
    await expect(page.locator("main")).toContainText("BN-SAMPLE-0001");

    const link = page.getByRole("link", { name: /^Dispute with CIC, opens the CIC website/ }).first();
    await expect(link).toHaveAttribute("href", "https://www.creditinfo.gov.ph/dispute/");
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", /noopener/);

    // The user marks the state. Nothing resolves by itself.
    await page.getByRole("button", { name: /^Mark as disputed with CIC/ }).first().click();
    const status = (text) => page.locator("span.rounded-sm", { hasText: new RegExp(`^${text}$`) });
    await expect(status("Disputed with CIC").first()).toBeVisible();
    await expect(status("Resolved by CIC")).toHaveCount(0);
    await page.getByRole("button", { name: /^Mark as resolved by CIC/ }).first().click();
    await expect(status("Resolved by CIC").first()).toBeVisible();

    // The institution's report for the same business shows the sample panels too.
    await page.getByRole("link", { name: "Switch to institution" }).click();
    await page.getByRole("link", { name: "Credit report" }).first().click();
    await expect(page.getByRole("heading", { name: "DTI registration" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "CIC credit information" })).toBeVisible();
  });

  test("the regulator view shows made-up totals only, and hides small groups", async ({ session }) => {
    const page = await session();
    const before = await counts();
    await page.goto("/regulator");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(badges(page)).toHaveCount(1);
    const text = await page.locator("main").innerText();
    // A group with fewer than 10 MSMEs has its figures left out.
    expect(text).toContain("Fewer than 10");
    expect(text).not.toMatch(/Dela Cruz|Santos Bakery|Rosa|BN-SAMPLE/);
    const raw = await (await page.request.get("/regulator")).text();
    expect(raw).not.toMatch(/BN-SAMPLE|Dela Cruz General|Santos Bakery/);
    expect(await counts()).toEqual(before);
  });

  test("one SAMPLE mark shows on every sample page and on no registered or login page", async ({ session }) => {
    const page = await session();
    for (const path of ["/msme", "/msme/transactions", "/msme/debts", "/msme/accounts", "/msme/documents", "/msme/profile", "/institution", "/institution/records", "/regulator"]) {
      await page.goto(path);
      await expect(badges(page), path).toHaveCount(1);
    }
    for (const path of ["/", "/login", "/register", "/privacy"]) {
      await page.goto(path);
      await expect(badges(page), path).toHaveCount(0);
    }

    // Registered accounts never get sample data, a sample mark, or simulated DTI and CIC records.
    const [msme, institution] = [msmeAccount(60), institutionAccount(60)];
    const [m, i] = [await session(), await session()];
    await registerMsme(m, msme);
    await registerInstitution(i, institution);
    for (const path of ["/account", "/account/records", "/account/loans", "/account/review", "/account/profile", "/account/access", "/account/settings"]) {
      await m.goto(path);
      await expect(m.getByText("Loading")).toHaveCount(0, { timeout: 15000 }).catch(() => {});
      const body = await m.locator("body").innerText();
      expect(body, path).not.toMatch(/BN-SAMPLE|Dela Cruz|JuanHand|Aling Rosa|Dalisay|Lakbay|CIC credit information/);
      await expect(badges(m), path).toHaveCount(0);
    }
    for (const path of ["/account", "/account/disputes", "/account/settings"]) {
      await i.goto(path);
      const body = await i.locator("body").innerText();
      expect(body, path).not.toMatch(/BN-SAMPLE|Dela Cruz|JuanHand|Aling Rosa|Dalisay|Lakbay/);
      await expect(badges(i), path).toHaveCount(0);
    }
  });

  test("switching between the sample pairs shows the right people each time", async ({ session }) => {
    const page = await session();
    await page.goto("/login");
    await page.getByRole("link", { name: "Continue as the MSME" }).nth(1).click();
    await page.waitForURL("**/msme");
    await expect(page.getByRole("heading", { name: /Rosa/ }).first()).toBeVisible();
    await expect(page.locator("body")).not.toContainText("Juan Dela Cruz");
    await page.goto("/login");
    await page.getByRole("link", { name: "Continue as the MSME" }).first().click();
    await page.waitForURL("**/msme");
    await expect(page.locator("body")).toContainText("Juan Dela Cruz");
    await expect(page.locator("body")).not.toContainText("Aling Rosa");
    // The landing page's sample buttons open the dispute pair.
    await page.goto("/");
    await page.getByRole("link", { name: "Open the institution dashboard" }).click();
    await page.waitForURL("**/institution");
    await expect(page.locator("main")).toContainText("Dela Cruz");
  });
});
