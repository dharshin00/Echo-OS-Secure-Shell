import { chromium } from "playwright";
import fs from "node:fs";
let b = await chromium.launch({ channel: "msedge" });
try {
  const page = await b.newPage();
  await page.goto("http://127.0.0.1:4173");
  let input = page.getByLabel("Command", { exact: true });
  await input.waitFor();
  let results = [];
  for (let [prompt, target] of [
    ["list", "list files"],
    ["files", "find txt files"],
    ["usage", "memory usage"],
    ["usage", "disk usage"],
    ["show", "show processes"],
    ["system", "system info"],
    ["space", "disk usage"],
    ["interfaces", "network interfaces"],
    ["ram", "memory usage"],
    ["history", "show history"],
  ]) {
    await input.fill(prompt);
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    let labels = await page
      .locator(".suggest")
      .evaluateAll((nodes) => nodes.map((n) => n.firstChild.textContent));
    results.push({
      prompt,
      target,
      labels,
      hit: labels.slice(0, 3).includes(target),
    });
  }
  console.log(results.filter((x) => x.hit).length, "/ 10");
  fs.writeFileSync("relevance-results.json", JSON.stringify(results, null, 2));
  await page.getByRole("button", { name: "Voice assistant" }).click();
  await page.locator("input[type=file]").setInputFiles(process.argv[2]);
  await page.waitForFunction(
    () =>
      document.querySelector("input[aria-label=Command]").value ===
      "list files",
    null,
    { timeout: 15000 },
  );
  console.log("Browser audio upload passed");
} finally {
  await b.close();
}
