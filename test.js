import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import WebSocket from "ws";
import { once } from "node:events";
import { Tree, Heap, parse, policy, Tickets } from "./core.js";
import { execute, child, helper } from "./engine.js";
import { lab } from "./lab.js";
const root = fs.mkdtempSync(path.resolve(".test-"));
fs.writeFileSync(path.join(root, "sample.txt"), "hello");
test.after(() => fs.rmSync(root, { recursive: true, force: true }));
test("entity extraction and argv", () => {
  assert.deepEqual(parse("please copy one to two").argv, [
    "cp",
    "-nT",
    "--",
    "one",
    "two",
  ]);
  assert.deepEqual(parse("find txt files").args, ["*.txt"]);
  assert.throws(() => parse("create folder"));
  assert.throws(() => parse("ls -a", true));
  assert.equal(parse("ls", true).id, "list");
});
test("weighted prefix, range, lower bound, reset", () => {
  let t = new Tree(5);
  assert.throws(() => t.pick(0));
  t.add(2, 3);
  t.add(5, 2);
  assert.equal(t.sum(0), 0);
  assert.equal(t.sum(4), 3);
  assert.equal(t.range(2, 5), 5);
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((i) => t.pick(i)),
    [2, 2, 2, 5, 5],
  );
  t.add(2, -3);
  assert.equal(t.pick(0), 5);
  for (let fn of [
    () => t.add(0, 1),
    () => t.add(1, -1),
    () => t.sum(6),
    () => t.pick(2),
  ])
    assert.throws(fn);
});
test("heap priority and ties", () => {
  let h = new Heap();
  for (let id of [5, 4, 3, 2, 1]) h.push({ key: id % 2, id });
  assert.deepEqual(
    Array.from({ length: 5 }, () => h.pop().id),
    [2, 4, 1, 3, 5],
  );
});
test("ticket substitution burns ticket", () => {
  let t = new Tickets(),
    k = t.issue("one");
  assert.throws(() => t.use(k, "two"));
  assert.throws(() => t.use(k, "one"));
});
test("workspace operations", async () => {
  for (let s of [
    "create folder docs",
    "copy sample.txt to docs/a.txt",
    "move docs/a.txt to b.txt",
    "read b.txt",
    "delete b.txt",
  ]) {
    let r = await execute(
      root,
      "",
      parse(s),
      () => {},
      new AbortController().signal,
    );
    assert.equal(r.code, 0);
    if (s === "read b.txt") assert.equal(r.out, "hello");
  }
  assert.throws(() => policy(root, "", parse("create file sample.txt")));
});
test("cancel managed child", async () => {
  let a = new AbortController(),
    r = child(
      process.execPath,
      ["-e", "setTimeout(()=>{},5000)"],
      root,
      null,
      a.signal,
    );
  a.abort();
  assert.equal((await r).err, "Cancelled");
});
test("psutil rows", async () =>
  assert.ok(JSON.parse(await helper("metrics")).rows.length));
test("isolated policy laboratory", async (t) => {
  for (let result of await lab(root))
    await t.test(result.name, () =>
      assert.equal(result.actual, result.expected),
    );
});
test("HTTP, origin, WS preview, execution, confirmation, redaction and queue", async () => {
  let port = 4289,
    origin = "http://127.0.0.1:" + port;
  let server = spawn(process.execPath, ["server.js", "--demo"], {
    env: { ...process.env, ECHO_TEST: "1", PORT: String(port) },
    windowsHide: true,
  });
  try {
    await once(server.stdout, "data");
    assert.equal((await fetch(origin + "/health")).status, 200);
    let bad = new WebSocket(origin.replace("http", "ws") + "/ws", {
      origin: "https://example.org",
    });
    await once(bad, "error");
    let socket = new WebSocket(origin.replace("http", "ws") + "/ws", {
      origin,
    });
    await once(socket, "open");
    async function ask(data) {
      return new Promise((resolve) => {
        function receive(b) {
          let v = JSON.parse(b);
          if ("stdout" in v) return;
          socket.off("message", receive);
          resolve(v);
        }
        socket.on("message", receive);
        socket.send(JSON.stringify(data));
      });
    }
    let name = "private" + Date.now() + ".txt",
      text = "create file " + name;
    let { preview } = await ask({ action: "preview", text });
    assert.ok((await ask({ action: "run", ...preview })).error);
    preview = (await ask({ action: "preview", text })).preview;
    let r = await ask({ action: "run", ...preview, confirm: true });
    if ("stdout" in r) r = JSON.parse((await once(socket, "message"))[0]);
    assert.equal(r.done.code, 0);
    assert.ok(!JSON.stringify(r.state.history).includes(name));
    assert.ok(
      (
        await ask({
          action: "schedule",
          text: "delete " + name,
          priority: 1,
          delay: 0,
          repeat: 0,
        })
      ).error,
    );
    assert.ok(
      (
        await ask({
          action: "schedule",
          text: "list files",
          priority: 1,
          delay: 0,
          repeat: 0,
        })
      ).notice,
    );
    await new Promise((resolve) => setTimeout(resolve, 650));
    let state = (await ask({ action: "state" })).state;
    assert.equal(state.jobs[0].status, "done");
    assert.ok(state.weights[0] > 0);
    socket.close();
  } finally {
    server.kill();
  }
});
import { recommend } from "./ranking.js";
test("weighted recommendation only uses eligible candidates", () => {
  const items = [
    { n: 0, id: "list" },
    { n: 8, id: "memory" },
  ];
  assert.equal(recommend(items, () => 0)[0].id, "list");
  assert.equal(recommend(items, () => 0.1)[0].id, "memory");
  assert.deepEqual(recommend([]), []);
});
