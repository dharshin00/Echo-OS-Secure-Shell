import { recommend } from "./ranking.js";
import React, { useState as use, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutGrid,
  Mic,
  Terminal,
  Folder,
  Activity,
  Cpu,
  CalendarClock,
  History,
  BrainCircuit,
  ShieldCheck,
  ScrollText,
  FlaskConical,
  Settings,
  AudioLines,
  ArrowUpRight,
  ChevronRight,
  HardDrive,
  Square,
  Paperclip,
  Play,
  CheckCircle2,
  Radio,
  Clock3,
} from "lucide-react";
const pages = [
  "Command centre",
  "Voice assistant",
  "Terminal",
  "Workspace",
  "Processes",
  "System monitor",
  "Job scheduler",
  "Command history",
  "Adaptive intelligence",
  "Security centre",
  "Audit logs",
  "Research lab",
  "Settings & docs",
];
const icons = [
  LayoutGrid,
  Mic,
  Terminal,
  Folder,
  Activity,
  Cpu,
  CalendarClock,
  History,
  BrainCircuit,
  ShieldCheck,
  ScrollText,
  FlaskConical,
  Settings,
];
const examples = [
  "list files",
  "where am i",
  "go to projects",
  "find txt files",
  "create folder reports",
  "create file draft.txt",
  "copy welcome.txt to copy.txt",
  "move copy.txt to final.txt",
  "delete final.txt",
  "read welcome.txt",
  "system info",
  "disk usage",
  "memory usage",
  "show processes",
  "network interfaces",
  "show history",
  "backup workspace",
  "help",
  "cancel job 1",
];
const time = (t) => new Date(t).toLocaleTimeString(),
  pct = (x) => (x == null ? "—" : x.toFixed(1) + "%");
let ws,
  rec,
  ctx,
  stream,
  timer,
  animation,
  log = [],
  cursor = 0;
function send(action, data = {}) {
  if (ws?.readyState === 1) ws.send(JSON.stringify({ action, ...data }));
}
function ReactMemoCandidates(items, state, text) {
  let options = items.filter(
    (c) => c.risk === "Read only" && !["enter", "preview"].includes(c.id),
  );
  const seed =
    state.weights.reduce((a, b, i) => a + b * (i + 3), 1) + text.length;
  return recommend(options, () => Math.abs(Math.sin(seed * 37)) % 1);
}
function App() {
  const [page, go] = use(0),
    [state, set] = use<any>(),
    [text, edit] = use(""),
    [source, mode] = use("text"),
    [preview, show] = use<any>(),
    [msg, note] = use(""),
    [output, write] = use(""),
    [done, end] = use<any>(),
    [running, run] = use(false),
    [record, mark] = use(false),
    [filter, search] = use(""),
    [offset, flip] = use(0),
    [index, select] = use(1),
    [online, connect] = use(false),
    [delay, wait] = use(5),
    [priority, rank] = use(1),
    [repeat, loop] = use(0);
  let wave = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    ws = new WebSocket("ws://" + location.host + "/ws");
    ws.onopen = () => {
      connect(true);
      send("state");
    };
    ws.onclose = () => {
      connect(false);
      note("Disconnected. Refresh to reconnect.");
      run(false);
    };
    ws.onmessage = (e) => {
      let m = JSON.parse(e.data);
      if (m.state) set(m.state);
      if (m.preview) show(m.preview);
      if (m.error) {
        note(m.error);
        run(false);
        show(null);
      }
      if (m.notice) note(m.notice);
      if (m.stdout || m.stderr)
        write((x) => (x + (m.stdout || m.stderr)).slice(-65536));
      if (m.done) {
        run(false);
        end(m.done);
        if (m.done.error) note(m.done.error);
      }
    };
    let t = setInterval(() => send("state"), 4500);
    return () => {
      clearInterval(t);
      ws.close();
    };
  }, []);
  function change(s, src = "text") {
    edit(s);
    mode(src);
    show(null);
    note("");
  }
  function propose(s = text, src = source) {
    let timed =
      src !== "direct" &&
      s.match(/^schedule (.+) in (\d+) (seconds?|minutes?)$/i);
    if (timed) {
      s = timed[1];
      wait(Number(timed[2]) * (timed[3].startsWith("m") ? 60 : 1));
      open(6);
    }
    change(s, src);
    send("preview", { text: s, source: src });
  }
  function open(i) {
    go(i);
    search("");
    flip(0);
    show(null);
    note("");
  }
  async function transcribe(file, src) {
    try {
      if (file.size > 12000000) throw Error("File too large");
      note("Transcribing locally…");
      let offline = new OfflineAudioContext(1, 480000, 16000),
        audio = await offline.decodeAudioData(await file.arrayBuffer());
      if (audio.duration > 30.1) throw Error("Use up to 30 seconds");
      let pcm = Int16Array.from(
        audio.getChannelData(0).slice(0, 480000),
        (v) => Math.min(1, Math.max(-1, v)) * 32767,
      );
      let r = await fetch("/speech", { method: "POST", body: pcm }),
        s = await r.text();
      if (!r.ok || !s) throw Error(s || "No speech detected. Try again.");
      change(s, src);
    } catch (e) {
      note(e.message);
    }
  }
  async function mic() {
    if (record) {
      rec.stop();
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      ctx = new AudioContext();
      let a = ctx.createAnalyser(),
        buf = new Uint8Array(256);
      ctx.createMediaStreamSource(stream).connect(a);
      function draw() {
        let c = wave.current?.getContext("2d");
        if (c) {
          a.getByteTimeDomainData(buf);
          c.clearRect(0, 0, 256, 40);
          c.strokeStyle = "#49e6ac";
          c.beginPath();
          buf.forEach((n, i) => c.lineTo(i, 20 + (n - 128) * 0.65));
          c.stroke();
        }
        animation = requestAnimationFrame(draw);
      }
      rec = new MediaRecorder(stream);
      let parts = [];
      rec.ondataavailable = (e) => parts.push(e.data);
      rec.onstop = () => {
        clearTimeout(timer);
        stream.getTracks().forEach((t) => t.stop());
        ctx.close();
        cancelAnimationFrame(animation);
        mark(false);
        transcribe(new Blob(parts), "voice");
      };
      rec.start();
      mark(true);
      draw();
      timer = setTimeout(() => rec.stop(), 29000);
    } catch (e) {
      stream?.getTracks().forEach((t) => t.stop());
      note(
        "Microphone unavailable · " +
          e.name +
          ". Check browser permission or attach audio.",
      );
    }
  }
  if (!state) return <main>{msg || "Connecting to Echo OS…"}</main>;
  const {
    metrics: m,
    jobs,
    history,
    catalog,
    weights,
    cwd,
    entries,
    report,
  } = state;
  let active = jobs.filter((j) => ["queued", "running"].includes(j.status)),
    matches = (x) =>
      JSON.stringify(x).toLowerCase().includes(filter.toLowerCase());
  let candidates = catalog
    .map((c, i) => ({ ...c, n: weights[i], example: examples[i], i }))
    .filter(
      (c) =>
        !text ||
        [c.example, c.why, c.exe].some((v) =>
          v.toLowerCase().includes(text.toLowerCase()),
        ),
    )
    .sort((a, b) => b.n - a.n);
  const suggestions = ReactMemoCandidates(candidates, state, text);
  const stats = (
    <div className="stats">
      {[
        [Cpu, "CPU usage", pct(m.cpu), m.cpu],
        [Activity, "Memory", pct(m.memory), m.memory],
        [HardDrive, "Disk usage", pct(m.disk), m.disk],
        [CalendarClock, "Active jobs", active.length, null],
      ].map(([Icon, title, v, n]: any, i) => (
        <article key={title}>
          <span>
            <Icon size={16} />
            {title}
          </span>
          <strong>{v}</strong>
          {i === 3 ? (
            <small>
              {active.filter((j) => j.status === "running").length} running ·{" "}
              {active.filter((j) => j.status === "queued").length} queued
            </small>
          ) : (
            <div className="track">
              <div style={{ width: (n || 0) + "%" }} />
            </div>
          )}
        </article>
      ))}
    </div>
  );
  const find = (
    <input
      className="find"
      placeholder="Filter results…"
      value={filter}
      onChange={(e) => {
        search(e.target.value);
        flip(0);
      }}
    />
  );
  function table(headers, rows) {
    return (
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {headers.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {row.map((v, j) => (
                  <td key={j}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>No matching records yet.</p>}
      </div>
    );
  }
  const activity = (rows) =>
    table(
      ["Time", "Intent", "Decision", "Result", "Duration"],
      rows.map((h) => [
        time(h.t),
        h.intent,
        <b className={h.decision === "Denied" ? "bad" : ""}>{h.decision}</b>,
        h.result,
        h.ms == null ? "—" : h.ms + " ms",
      ]),
    );
  const input = (
    <section className="composer">
      <header>
        <h2>
          <AudioLines /> {page === 6 ? "Schedule inspection" : "Command input"}
        </h2>
        <small>LOCAL ONLY</small>
      </header>
      <div className="entry">
        <ChevronRight />
        <input
          aria-label="Command"
          placeholder="Describe what you want to do…"
          value={text}
          onChange={(e) =>
            change(e.target.value, source === "direct" ? "direct" : "text")
          }
          onKeyDown={(e) => {
            if (e.key === "Enter") propose();
            if (log.length && ["ArrowUp", "ArrowDown"].includes(e.key)) {
              cursor = Math.max(
                0,
                Math.min(log.length, cursor + (e.key === "ArrowUp" ? -1 : 1)),
              );
              change(log[cursor] || "");
            }
          }}
        />
        <label title="Attach audio">
          <Paperclip size={18} />
          <input
            hidden
            type="file"
            accept="audio/*"
            onChange={(e) =>
              e.target.files[0] && transcribe(e.target.files[0], "file")
            }
          />
        </label>
        <button
          aria-label="Microphone"
          className={record ? "bad" : ""}
          onClick={mic}
        >
          {record ? <Square /> : <Mic />}
        </button>
        <button
          className="primary"
          disabled={!text || running}
          onClick={() => propose()}
        >
          Preview <ArrowUpRight />
        </button>
      </div>
      {record && (
        <span>
          Recording · press stop <canvas width="256" height="40" ref={wave} />
        </span>
      )}
      <div className="row">
        {page === 2 && (
          <select
            value={source === "direct" ? "direct" : "text"}
            onChange={(e) => change("", e.target.value)}
          >
            <option value="text">Natural language</option>
            <option value="direct">Direct command</option>
          </select>
        )}
        <small>Try</small>
        {(page === 6 ? [0, 11, 12, 10] : [0, 12, 3, 4]).map((i) => (
          <button key={i} onClick={() => propose(examples[i], "text")}>
            {examples[i]}
          </button>
        ))}
      </div>
      {preview && (
        <div className="preview">
          <header>
            <code>{preview.argv.join(" ")}</code>
            <b>
              {preview.risk === "Read only"
                ? "Allowed"
                : "Confirmation required"}
            </b>
          </header>
          <p>
            {preview.id} · {preview.why} · /{preview.cwd} · {preview.confidence}
          </p>
          {page === 6 ? (
            <div className="row">
              Delay (s)
              <input
                type="number"
                min="0"
                value={delay}
                onChange={(e) => wait(+e.target.value)}
              />
              <select value={priority} onChange={(e) => rank(+e.target.value)}>
                {["High", "Medium", "Low"].map((x, i) => (
                  <option key={i} value={i}>
                    {x}
                  </option>
                ))}
              </select>
              <select onChange={(e) => loop(+e.target.value)} value={repeat}>
                <option value="0">Once</option>
                <option value="60">Every minute</option>
                <option value="3600">Hourly</option>
              </select>
              <button
                className="primary"
                onClick={() => {
                  send("schedule", { ...preview, delay, priority, repeat });
                  show(null);
                }}
              >
                Queue job
              </button>
            </div>
          ) : (
            <button
              className="primary"
              onClick={() => {
                run(true);
                write("");
                end(null);
                log.push(text);
                cursor = log.length;
                send("run", { ...preview, confirm: true });
                show(null);
              }}
            >
              <Play />
              {preview.risk === "Read only" ? "Execute" : "Confirm & execute"}
            </button>
          )}
        </div>
      )}
    </section>
  );
  const terminal = (
    <section className="terminal">
      <header>
        <h2>
          <Terminal />
          Terminal output
        </h2>
        <div className="row">
          {running ? (
            <button onClick={() => send("stop")}>Cancel</button>
          ) : (
            <small>
              {done ? "Exit " + done.code + " · " + done.ms + " ms" : "Idle"}
            </small>
          )}
          <button onClick={() => navigator.clipboard.writeText(output)}>
            Copy
          </button>
          <button
            onClick={() => {
              write("");
              end(null);
            }}
          >
            Clear
          </button>
        </div>
      </header>
      {page === 2 && find}
      <pre>
        <b>echo</b> <i>~/{cwd}</i> $ {log.at(-1)}
        {"\n"}
        {output
          ? output
              .split("\n")
              .filter((x) => page !== 2 || matches(x))
              .join("\n")
          : running
            ? "Running…"
            : done
              ? "Completed without output"
              : "Ready for your first command."}
      </pre>
    </section>
  );
  return (
    <>
      <aside>
        <h1>
          <AudioLines />
          Echo <em>OS</em>
        </h1>
        {pages.map((name, i) => {
          let Icon = icons[i];
          return (
            <React.Fragment key={i}>
              {[0, 3, 7, 11].includes(i) && (
                <small>
                  {
                    {
                      0: "CONTROL",
                      3: "ENVIRONMENT",
                      7: "INTELLIGENCE",
                      11: "TOOLS",
                    }[i]
                  }
                </small>
              )}
              <button
                className={page === i ? "selected" : ""}
                onClick={() => open(i)}
              >
                <Icon />
                {name}
              </button>
            </React.Fragment>
          );
        })}
        <footer>
          <ShieldCheck />
          Local session
        </footer>
      </aside>
      <main>
        <header className="top">
          <div>
            <small>
              ECHO OS &nbsp; / &nbsp; {page < 3 ? "CONTROL" : "CONSOLE"}
            </small>
            <h1>{pages[page]}</h1>
          </div>
          <span className="status">
            <Radio />
            {online ? state.mode : "Offline"}
          </span>
        </header>
        {msg && <p role="alert">{msg}</p>}
        {state.warning && <p>{state.warning}</p>}
        {[0, 5].includes(page) && stats}
        {page === 1 && (
          <p>
            Tap the microphone to start and stop, or attach up to 30 seconds of
            audio. Review the local transcript before previewing.
          </p>
        )}
        {[0, 1, 2, 3, 6].includes(page) && input}
        {[0, 1, 2, 3].includes(page) && terminal}
        {page === 0 && (
          <div className="split">
            <section>
              <header>
                <h2>
                  <History />
                  Recent activity
                </h2>
                <button onClick={() => open(7)}>View all ↗</button>
              </header>
              {activity(history.slice(0, 5))}
            </section>
            <section>
              <h2>
                <BrainCircuit />
                Suggestions
              </h2>
              {suggestions.slice(0, 4).map((c) => (
                <button
                  className="suggest"
                  key={c.id}
                  onClick={() => propose(c.example, "text")}
                >
                  {c.example}
                  <small>{c.n} uses ↗</small>
                </button>
              ))}
              {!suggestions.length && <p>Clear input to see suggestions.</p>}
              <p>First pick weighted by uses + 1.</p>
            </section>
          </div>
        )}
        {page === 3 && (
          <section>
            <h2>
              <Folder /> /{cwd}
              <button onClick={() => propose("go to /", "text")}>Root</button>
            </h2>
            {find}
            {table(
              ["Name", "Size", "Modified", "Action"],
              entries
                .filter(matches)
                .map((x) => [
                  <button
                    onClick={() =>
                      propose((x.folder ? "go to " : "read ") + x.name, "text")
                    }
                  >
                    {x.name}
                  </button>,
                  x.folder ? "Directory" : x.size + " B",
                  new Date(x.modified).toLocaleString(),
                  !x.folder && (
                    <button onClick={() => propose("delete " + x.name, "text")}>
                      Delete
                    </button>
                  ),
                ]),
            )}
          </section>
        )}
        {page === 4 && (
          <section>
            <p>Current account · {state.mode}</p>
            {find}
            {table(
              ["PID", "Process", "CPU %", "MiB", "Status", "Started", "Owner"],
              (m.rows || [])
                .filter(matches)
                .map((r) => r.map((v, i) => (i === 5 ? time(v * 1000) : v))),
            )}
          </section>
        )}
        {page === 5 && (
          <section>
            {table(
              ["Resource", "Value"],
              [
                ["Platform", m.system],
                ["Uptime", Math.floor(m.uptime / 60) + " min"],
                ["Processes", m.count ?? "Unavailable"],
                ["Interfaces", m.interfaces.join(", ")],
              ],
            )}
          </section>
        )}
        {page === 6 && (
          <section>
            <p>
              Read-only inspections run from the workspace root. Restart pauses
              pending work.
            </p>
            {table(
              ["Job", "Due", "Priority", "Status", "Duration", "Manage"],
              jobs.map((j) => [
                j.id + " · " + j.intent,
                time(j.due),
                ["High", "Medium", "Low"][j.priority],
                j.status,
                j.ms == null ? "—" : j.ms + " ms",
                ["queued", "running", "paused"].includes(j.status) && (
                  <button
                    onClick={() => {
                      open(2);
                      propose("cancel job " + j.id, "text");
                    }}
                  >
                    Cancel
                  </button>
                ),
              ]),
            )}
          </section>
        )}
        {[7, 9, 10].includes(page) && (
          <section>
            {find}
            <a
              download="echo.json"
              href={
                "data:application/json," +
                encodeURIComponent(JSON.stringify(history.filter(matches)))
              }
            >
              Export JSON
            </a>
            {activity(history.filter(matches).slice(offset, offset + 15))}
            <div className="row">
              <button disabled={!offset} onClick={() => flip(offset - 15)}>
                Previous
              </button>
              <button
                disabled={history.filter(matches).length <= offset + 15}
                onClick={() => flip(offset + 15)}
              >
                Next
              </button>
            </div>
          </section>
        )}
        {page === 8 && (
          <section>
            <h2>Fenwick tree · cumulative usage</h2>
            <p>
              Each node stores a range total. Select an index to inspect its
              prefix.
            </p>
            <div className="row">
              {state.tree.slice(1).map((n, i) => (
                <button
                  className={i + 1 === index ? "selected" : ""}
                  key={i}
                  onClick={() => select(i + 1)}
                >
                  {i + 1} · {n}
                </button>
              ))}
            </div>
            <p>
              Prefix through {index} = {state.prefix[index - 1]} · Weighted draw
              = {state.sample || "No usage"}
            </p>
            <button
              onClick={() => {
                if (confirm("Reset usage frequencies?")) send("reset");
              }}
            >
              Reset preferences
            </button>
            <p>
              Matching candidates sorted by successful use count, then catalogue
              order.
            </p>
            <input
              placeholder="Filter suggestions"
              value={text}
              onChange={(e) => change(e.target.value)}
            />
            {table(
              ["Intent", "Example", "Uses"],
              candidates.map((c) => [c.id, c.example, c.n]),
            )}
            {activity(history.slice(0, 5))}
            <pre>{JSON.stringify(report?.ranking, null, 2)}</pre>
          </section>
        )}
        {page === 12 && (
          <section>
            <h2>Session settings</h2>
            <p>
              Change PORT, CONCURRENCY or RETENTION_DAYS in .env and restart.
              Use “schedule list files in 5 seconds” to open a timed preview.
              Local speech uses 16 kHz mono audio.
            </p>
            <button onClick={() => open(8)}>Manage usage preferences</button>
          </section>
        )}
        {[9, 12].includes(page) && (
          <section>
            <p>
              Local owner only · 5 second Linux timeout · no overwrites ·
              confirmations expire after 30 seconds. Direct mode accepts the
              executable and operands only.
            </p>
            {table(
              ["Executable", "Example", "Policy", "Explanation"],
              catalog.map((c, i) => [c.exe, examples[i], c.risk, c.why]),
            )}
          </section>
        )}
        {[9, 11].includes(page) && (
          <section>
            <button
              className="primary"
              onClick={() => {
                note("Evaluating…");
                send("benchmark");
              }}
            >
              Run local evaluation
            </button>
            <pre>
              {JSON.stringify(
                page === 9 ? report?.security : report,
                null,
                2,
              ) || "No results yet."}
            </pre>
          </section>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
