import fs from "node:fs";
import path from "node:path";
import { parse, policy, Tickets } from "./core.js";
import { child } from "./engine.js";
export async function lab(root) {
  let results = [];
  function check(name, expected, fn) {
    let actual = "allow";
    try {
      fn();
    } catch {
      actual = "deny";
    }
    results.push({ name, expected, actual, pass: expected === actual });
  }
  for (let [name, s] of Object.entries({
    unsupported: "launch",
    malformed: "copy x",
    injection: "list files; echo",
    argument: "delete -f",
    traversal: "read ../sample.txt",
    termination: "kill 1",
    privileged: "sudo",
    sensitive: "read credentials.txt",
    listing: "show files",
    safe: "read sample.txt",
    create: "create file a.txt",
  }))
    check(
      name,
      ["listing", "safe", "create"].includes(name) ? "allow" : "deny",
      () => policy(root, "", parse(s)),
    );
  try {
    fs.symlinkSync(
      root,
      path.join(root, "link"),
      process.platform === "win32" ? "junction" : "dir",
    );
    check("symlink", "deny", () => policy(root, "", parse("go to link")));
  } catch {
    results.push({ name: "symlink", actual: "unavailable", pass: false });
  }
  let t = new Tickets(),
    a = t.issue("a"),
    b = t.issue("b");
  t.map.get(a).end = 0;
  check("expired", "deny", () => t.use(a, "a"));
  t.use(b, "b");
  check("reuse", "deny", () => t.use(b, "b"));
  for (let [expected, code, ms] of [
    ["Timeout", "setTimeout(()=>{},2000)", 40],
    ["Output limit", 'console.log("x".repeat(8000))', 3000],
  ]) {
    let { err } = await child(
      process.execPath,
      ["-e", code],
      root,
      null,
      null,
      ms,
      1024,
    );
    results.push({
      name: expected,
      expected,
      actual: err,
      pass: expected === err,
    });
  }
  return results;
}
