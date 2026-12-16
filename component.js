import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(6000);
  await p.goto("http://127.0.0.1:4173");
  let input = p.getByLabel("Command", { exact: true });
  let click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await input.fill("create file sample-confirm.txt");
  await click("Preview");
  await p.getByText("Confirm & execute").waitFor();
  await input.fill("list files");
  assert.equal(await p.getByText("Confirm & execute").count(), 0);
  await input.fill("schedule list files in 8 seconds");
  await click("Preview");
  await p.getByText("Queue job").waitFor();
  assert.equal(await p.getByRole("spinbutton").inputValue(), "8");
  await click("Terminal");
  await p.locator("select").selectOption("direct");
  await input.fill("ls");
  await click("Preview");
  await click("Execute");
  await p.locator("pre").filter({ hasText: "welcome.txt" }).waitFor();
  await click("Clear");
  assert.ok(!(await p.locator("pre").innerText()).includes("welcome.txt"));
  await click("Processes");
  await p.getByPlaceholder("Filter results…").fill("node");
  await p.locator("td").filter({ hasText: "node" }).first().waitFor();
  for (let endpoint of ["catalog", "metrics", "jobs"]) {
    const r = await p.request.get("http://127.0.0.1:4173/api/" + endpoint, {
      headers: { "X-Echo-Client": "local" },
    });
    assert.equal(r.status(), 200);
  }
  console.log("Component and REST checks passed");
} finally {
  await b.close();
}
