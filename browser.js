import { chromium } from "playwright";
let browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  let page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  page.on("pageerror", (e) => console.error(e));
  await page.goto("http://127.0.0.1:4173");
  let click = (name) =>
    page
      .getByRole("button", { name, exact: true })
      .first()
      .click({ timeout: 5000 });
  await click("list files");
  await click("Execute");
  await page
    .getByText(/welcome.txt/)
    .first()
    .waitFor({ timeout: 5000 });
  await page.getByLabel("Command", { exact: true }).fill("");
  await page.locator("h1").last().click();
  await page.screenshot({
    path: "docs/screenshots/centre.png",
    fullPage: true,
  });
  await click("Job scheduler");
  await click("memory usage");
  await click("Queue job");
  await page.getByText(/Queued #/).waitFor();
  await page
    .getByRole("row")
    .filter({
      has: page.getByText(
        (await page.getByRole("alert").innerText()).split("#")[1] + " · memory",
        { exact: true },
      ),
    })
    .getByText("done", { exact: true })
    .first()
    .waitFor({ timeout: 15000 });
  await click("Terminal");
  await page.getByLabel("Command", { exact: true }).fill("unknown request");
  await click("Preview");
  await page.getByRole("alert").waitFor();
  await click("Adaptive intelligence");
  await page.getByPlaceholder("Filter suggestions").fill("");
  await page.getByText("list files", { exact: true }).first().waitFor();
  await page.locator("h1").last().click();
  await page.screenshot({ path: "docs/screenshots/tree.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Command centre");
  if (await page.evaluate(() => document.body.scrollWidth > innerWidth))
    throw Error("Mobile overflow");
  console.log("Browser workflows passed");
} finally {
  await browser.close();
}
