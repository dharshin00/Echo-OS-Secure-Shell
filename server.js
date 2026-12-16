import http from "node:http";
import { WebSocketServer } from "ws";
import { DatabaseSync } from "node:sqlite";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import { parse, policy, catalog, Tree, Tickets, Heap } from "./core.js";
import { linux, files, execute, helper, child } from "./engine.js";
if (process.getuid?.() === 0) throw Error("Use a non-root account");
process.umask(0o077);
const port = Number(process.env.PORT || 4173),
  host = "127.0.0.1:" + port,
  origin = "http://" + host;
const data = process.env.ECHO_TEST === "1" ? ".test-server" : ".data";
const root = path.resolve(data, "workspace");
if (fs.lstatSync(data, { throwIfNoEntry: false })?.isSymbolicLink())
  throw Error("Unsafe storage");
fs.mkdirSync(root, { recursive: true });
for (let p of [path.resolve(data), root])
  if (fs.realpathSync(p) !== p) throw Error("Unsafe storage");
if (process.argv.includes("--demo")) {
  for (let [name, text] of [
    ["welcome.txt", "Welcome to Echo OS. Try “find txt files”."],
    ["notes.md", "# Shell research"],
    ["metrics.csv", "time,value"],
    ["projects", ""],
  ]) {
    let f = path.join(root, name);
    if (!fs.existsSync(f))
      text ? fs.writeFileSync(f, text, { flag: "wx" }) : fs.mkdirSync(f);
  }
}
for (let suffix of ["", "-wal", "-shm", "-journal"]) {
  const st = fs.lstatSync(data + "/echo.db" + suffix, {
    throwIfNoEntry: false,
  });
  if (st && (!st.isFile() || st.nlink !== 1)) throw Error("Unsafe database");
}
const db = new DatabaseSync(data + "/echo.db");
db.exec(
  "CREATE TABLE IF NOT EXISTS audit(t INTEGER,source, intent,exe,risk,decision,result,code,ms,job,confirmed);CREATE TABLE IF NOT EXISTS freq(id PRIMARY KEY,n);CREATE TABLE IF NOT EXISTS jobs(id INTEGER PRIMARY KEY, intent,due,priority,status,ms,repeat);UPDATE jobs SET status='paused' WHERE status IN ('running','queued')",
);
const query = (sql, ...args) => db.prepare(sql).all(...args),
  run = (sql, ...args) => db.prepare(sql).run(...args);
const history = () =>
  query("SELECT * FROM audit ORDER BY rowid DESC LIMIT 1000");
const jobs = () => query("SELECT * FROM jobs ORDER BY id DESC LIMIT 100");
let metrics = {},
  busy = false,
  controllers = new Map(),
  active = 0;
async function refresh() {
  try {
    metrics = JSON.parse(await helper("metrics"));
  } catch {
    metrics = {};
  }
}
refresh();
setInterval(refresh, 7000);
function audit(
  c,
  decision,
  result,
  code = null,
  ms = null,
  job = null,
  source = "text",
) {
  run(
    "INSERT INTO audit VALUES(?,?,?,?,?,?,?,?,?,?,?)",
    Date.now(),
    source,
    c?.id || "unknown",
    c?.exe || "-",
    c?.risk || "Restricted",
    decision,
    result,
    code,
    ms,
    job,
    decision === "Confirmed" ? 1 : 0,
  );
  run(
    "DELETE FROM audit WHERE t<?",
    Date.now() - 86400000 * Number(process.env.RETENTION_DAYS || 30),
  );
}
function state(cwd) {
  let d = fs.statfsSync(root),
    counts = Object.fromEntries(
      query("SELECT * FROM freq").map((x) => [x.id, x.n]),
    );
  let tree = new Tree(catalog.length),
    weights = catalog.map((c, i) => {
      let n = counts[c.id] || 0;
      tree.add(i + 1, n);
      return n;
    });
  let total = tree.sum(weights.length);
  let entries = [],
    warning;
  try {
    entries = files(root, cwd);
  } catch (e) {
    warning = e.message;
  }
  return {
    cwd,
    warning,
    entries,
    catalog,
    weights,
    tree: tree.b,
    prefix: weights.map((_, i) => tree.sum(i + 1)),
    sample: total ? catalog[tree.pick(Math.random() * total) - 1].id : null,
    history: history(),
    jobs: jobs(),
    metrics: {
      ...metrics,
      uptime: os.uptime(),
      memory: 100 - (100 * os.freemem()) / os.totalmem(),
      disk: 100 - (100 * d.bavail) / d.blocks,
      system: os.type() + " " + os.release(),
      interfaces: Object.keys(os.networkInterfaces()),
    },
    mode: linux
      ? "Linux · " +
        (os.release().toLowerCase().includes("microsoft") ? "WSL" : "native")
      : "Restricted demo · Windows",
    report: fs.existsSync("results.json")
      ? JSON.parse(fs.readFileSync("results.json"))
      : null,
  };
}
function cancel(id) {
  if (
    !run(
      "UPDATE jobs SET status='cancelled' WHERE id=? AND status IN ('queued','running','paused')",
      id,
    ).changes
  )
    throw Error("No active Echo job");
  controllers.get(id)?.abort();
  return "Cancelled job " + id;
}
async function perform(c, cwd, send, controller, id, source) {
  let start = performance.now(),
    r;
  try {
    r = await execute(root, cwd, c, send, controller.signal, history, cancel);
  } catch (e) {
    r = { err: e.code ? "Filesystem operation failed" : e.message, code: 1 };
  }
  r.ms = +(performance.now() - start).toFixed(2);
  audit(
    c,
    c.risk === "Read only" ? "Allowed" : "Confirmed",
    r.code
      ? r.err?.match(/^(Timeout|Cancelled|Output limit)$/)?.[0] || "Failed"
      : "Success",
    r.code,
    r.ms,
    id,
    source,
  );
  if (!r.code)
    run(
      "INSERT INTO freq VALUES(?,1) ON CONFLICT(id) DO UPDATE SET n=n+1",
      c.id,
    );
  return r;
}
const capacity = Math.max(1, Math.min(4, Number(process.env.CONCURRENCY || 2)));
setInterval(() => {
  let queue = new Heap();
  for (let j of query(
    "SELECT * FROM jobs WHERE status='queued' AND due<=?",
    Date.now(),
  ))
    queue.push({ ...j, key: j.due + j.priority * 60000 });
  while (active < capacity && queue.a.length) {
    let j = queue.pop(),
      c = catalog.find((x) => x.id === j.intent),
      controller = new AbortController();
    if (!schedulable(c)) {
      cancel(j.id);
      continue;
    }
    controllers.set(j.id, controller);
    active++;
    run("UPDATE jobs SET status='running' WHERE id=?", j.id);
    perform(parse(c.exe, true), "", () => {}, controller, j.id, "job")
      .then((r) => {
        run(
          "UPDATE jobs SET status=?,ms=?,due=? WHERE id=? AND status='running'",
          r.code ? "failed" : j.repeat ? "queued" : "done",
          r.ms,
          j.repeat ? Date.now() + j.repeat * 1000 : j.due,
          j.id,
        );
      })
      .finally(() => {
        controllers.delete(j.id);
        active--;
      });
  }
}, 250);
function schedulable(c) {
  return (
    c?.risk === "Read only" &&
    ["list", "memory", "system", "disk", "network", "location"].includes(c.id)
  );
}
let speech = false;
const server = http.createServer(async (req, res) => {
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; connect-src 'self' ws://" +
      host +
      "; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  );
  res.setHeader("Cache-Control", "no-store");
  if (req.headers.host !== host) return res.writeHead(403).end();
  if (
    req.method === "POST" &&
    req.headers.origin === origin &&
    req.url === "/speech" &&
    !speech
  ) {
    speech = true;
    try {
      let data = [],
        size = 0;
      for await (let chunk of req) {
        size += chunk.length;
        if (size > 960000) throw Error();
        data.push(chunk);
      }
      res.end(await helper("speech", Buffer.concat(data)));
    } catch {
      res.writeHead(400).end("Check the local Vosk model and 30 second limit.");
    } finally {
      speech = false;
    }
    return;
  }
  const routes = {
    "/": ["index.html", "text/html"],
    "/app.js": ["app.js", "text/javascript"],
    "/style.css": ["style.css", "text/css"],
  };
  if (
    req.method === "GET" &&
    ["/api/catalog", "/api/jobs", "/api/metrics"].includes(req.url) &&
    req.headers["x-echo-client"] === "local"
  ) {
    res.setHeader("Content-Type", "application/json");
    return res.end(
      JSON.stringify(
        req.url === "/api/catalog"
          ? catalog
          : req.url === "/api/jobs"
            ? jobs()
            : state("").metrics,
      ),
    );
  }
  if (req.method === "GET" && req.url === "/health") {
    res.setHeader("Content-Type", "application/json");
    return res.end(JSON.stringify({ linux, active }));
  }
  if (!Object.hasOwn(routes, req.url)) return res.writeHead(404).end();
  let [file, type] = routes[req.url];
  res.setHeader("Content-Type", type + "; charset=utf-8");
  fs.createReadStream("public/" + file)
    .on("error", () => res.end("Run npm run build"))
    .pipe(res);
});
const ws = new WebSocketServer({
  server,
  maxPayload: 2048,
  verifyClient: ({ origin: o, req }) =>
    o === origin && req.headers.host === host && req.url === "/ws",
});
ws.on("connection", (socket) => {
  let cwd = "",
    controller = null,
    session = new Tickets(),
    windowStart = Date.now(),
    requests = 0;
  const send = (x) => {
    if (socket.readyState === 1) socket.send(JSON.stringify(x));
  };
  socket.on("close", () => controller?.abort());
  socket.on("message", async (buf) => {
    let c,
      source = "text";
    try {
      if (Date.now() - windowStart > 10000) {
        windowStart = Date.now();
        requests = 0;
      }
      if (++requests > 60) return socket.close(1008);
      let m = JSON.parse(buf);
      if (m.action === "stop") return controller?.abort();
      if (m.action === "state") return send({ state: state(cwd) });
      if (m.action === "reset") {
        run("DELETE FROM freq");
        return send({ state: state(cwd) });
      }
      if (m.action === "benchmark") {
        if (busy) throw Error("Research running");
        busy = true;
        try {
          let r = await child(
            process.execPath,
            ["research.js"],
            process.cwd(),
            null,
            null,
            30000,
          );
          if (r.code) throw Error("Evaluation failed");
          send({ state: state(cwd), notice: "Evaluation complete" });
        } finally {
          busy = false;
        }
        return;
      }
      if (controller) throw Error("Already running");
      source = ["voice", "direct", "file"].includes(m.source)
        ? m.source
        : "text";
      c = parse(m.text, source === "direct");
      policy(root, cwd, c);
      let key = JSON.stringify([cwd, c.argv]);
      if (m.action === "schedule") {
        if (
          !schedulable(c) ||
          ![0, 1, 2].includes(m.priority) ||
          !Number.isInteger(m.delay) ||
          m.delay < 0 ||
          m.delay > 86400 ||
          ![0, 60, 3600].includes(m.repeat) ||
          query("SELECT id FROM jobs WHERE status IN ('queued','running')")
            .length >= 32
        )
          throw Error("Restricted schedule");
        let id = run(
          "INSERT INTO jobs(intent,due,priority,status,repeat) VALUES(?,?,?,'queued',?)",
          c.id,
          Date.now() + m.delay * 1000,
          m.priority,
          m.repeat,
        ).lastInsertRowid;
        audit(c, "Allowed", "Scheduled", null, null, id, source);
        return send({ state: state(cwd), notice: "Queued #" + id });
      }
      if (m.action === "preview")
        return send({
          preview: {
            ...c,
            cwd,
            ticket: session.issue(key),
            text: m.text,
            source,
          },
        });
      if (m.action !== "run") throw Error("Unsupported action");
      session.use(m.ticket, key);
      if (c.risk !== "Read only" && m.confirm !== true)
        throw Error("Confirmation required");
      controller = new AbortController();
      let r = await perform(c, cwd, send, controller, null, source);
      controller = null;
      cwd = r.next ?? cwd;
      send({
        done: { ms: r.ms, code: r.code, error: r.err },
        state: state(cwd),
      });
    } catch (e) {
      audit(c, "Denied", "Rejected", null, null, null, source);
      send({
        error:
          e.code || e instanceof SyntaxError ? "Invalid request" : e.message,
      });
    }
  });
});
server.listen(port, "127.0.0.1", () => console.log(origin));
