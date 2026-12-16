import { Tree, Heap, parse, policy } from "./core.js";
import { execute, linux } from "./engine.js";
import { lab } from "./lab.js";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
const now = () => performance.now();
const root = fs.mkdtempSync(path.resolve(".test-research-"));
fs.writeFileSync(path.join(root, "sample.txt"), "hello");
const report = {
  hardware: os.cpus()[0].model,
  os: os.type() + " " + os.release(),
  runtime: process.version,
  mode: linux ? "Linux" : "restricted demo",
  date: new Date(),
  ranking: [],
};
let sink = 0;
function bench(fn, n = 5000) {
  let s = now();
  for (let i = 0; i < n; i++) sink += fn(i) || 0;
  return +((1000 * (now() - s)) / n).toFixed(4);
}
for (let n of [32, 512, 8192]) {
  let tree = new Tree(n),
    a = Array(n).fill(1);
  for (let i = 1; i <= n; i++) tree.add(i, 1);
  const idx = (i) => (i * 7919) % n;
  let treeUpdate = bench((i) => tree.add(idx(i) + 1, 1)),
    arrayUpdate = bench((i) => {
      a[idx(i)]++;
    });
  let total = tree.sum(n),
    w = (i) => (i * 7919) % total;
  let treePrefix = bench((i) => tree.sum(idx(i) + 1)),
    arrayPrefix = bench((i) => {
      let x = 0;
      for (let j = idx(i); j >= 0; j--) x += a[j];
      return x;
    });
  let treeSelect = bench((i) => tree.pick(w(i))),
    arraySelect = bench((i) => {
      let k = w(i),
        j = 0;
      while (k >= a[j]) k -= a[j++];
      return j + 1;
    });
  report.ranking.push({
    n,
    unit: "µs/op",
    treeUpdate,
    arrayUpdate,
    treePrefix,
    arrayPrefix,
    treeSelect,
    arraySelect,
  });
}
let cases = JSON.parse(fs.readFileSync("heldout.json")),
  matrix = {},
  correct = 0,
  exact = 0,
  args = 0,
  supported = 0,
  rejected = 0;
for (let [s, label, argv] of cases) {
  let c;
  try {
    c = parse(s);
  } catch {}
  let pred = c?.id || "reject";
  matrix[label] ??= {};
  matrix[label][pred] = (matrix[label][pred] || 0) + 1;
  correct += +(label === pred);
  if (argv) {
    supported++;
    exact += +(JSON.stringify(c?.argv) === JSON.stringify(argv));
    args += +(
      !!c &&
      JSON.stringify(c.args) === JSON.stringify(argv.slice(1 + c.flags.length))
    );
  } else rejected += +(pred === "reject");
}
let p = 0,
  r = 0,
  f = 0;
for (let [label, row] of Object.entries(matrix)) {
  let tp = row[label] || 0,
    precision =
      tp /
      (Object.values(matrix).reduce((a, b) => a + (b[label] || 0), 0) || 1),
    recall = tp / Object.values(row).reduce((a, b) => a + b, 0);
  p += precision;
  r += recall;
  f += (2 * precision * recall) / (precision + recall || 1);
}
let k = Object.keys(matrix).length;
report.intent = {
  n: cases.length,
  accuracy: correct / cases.length,
  macroPrecision: p / k,
  macroRecall: r / k,
  macroF1: f / k,
  matrix,
  exact,
  supported,
  args,
  rejected,
  unsupported: cases.length - supported,
};
let n = 100,
  parseMs = 0,
  validateMs = 0,
  execMs = 0,
  start = now();
for (let i = 0; i < n; i++) {
  let t = now(),
    c = parse("show files");
  parseMs += now() - t;
  t = now();
  policy(root, "", c);
  validateMs += now() - t;
  t = now();
  let result = await execute(
    root,
    "",
    c,
    () => {},
    new AbortController().signal,
  );
  if (result.code) throw Error("Listing failed");
  execMs += now() - t;
}
report.meanMs = {
  n,
  nlp: parseMs / n,
  validation: validateMs / n,
  execution: execMs / n,
  total: (now() - start) / n,
};
report.security = await lab(root);
report.scheduling = ["FIFO", "Heap"].map((method) => {
  let jobs = Array.from({ length: 2000 }, (_, id) => ({
      id,
      key: (id * 7 + 2) % 3,
      duration: 1 + (id % 13),
    })),
    h = new Heap(),
    t = now();
  if (method === "Heap") for (let j of jobs) h.push(j);
  let clock = 0,
    wait = 0,
    high = 0,
    count = 0,
    turn = 0;
  for (let i = 0; i < jobs.length; i++) {
    let j = method === "Heap" ? h.pop() : jobs[i];
    wait += clock;
    if (!j.key) {
      count++;
      high += clock;
    }
    clock += j.duration;
    turn += clock;
  }
  return {
    method,
    n: jobs.length,
    dispatchMs: now() - t,
    meanWait: wait / jobs.length,
    meanHighWait: high / count,
    turnaround: turn / jobs.length,
    jobsPerSimulatedSecond: (1000 * jobs.length) / clock,
  };
});
fs.rmSync(root, { recursive: true, force: true });
fs.writeFileSync("results.json", JSON.stringify(report, null, 2));
console.log(
  JSON.stringify({
    ...report,
    security: report.security.filter((x) => !x.pass),
  }),
);
