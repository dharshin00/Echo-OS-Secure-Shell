import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
export { Tree } from "./ranking.js";
export class Heap {
  a = [];
  less(x, y) {
    return x.key < y.key || (x.key === y.key && x.id < y.id);
  }
  push(x) {
    let i = this.a.length;
    while (i && this.less(x, this.a[(i - 1) >> 1])) {
      this.a[i] = this.a[(i - 1) >> 1];
      i = (i - 1) >> 1;
    }
    this.a[i] = x;
  }
  pop() {
    let a = this.a,
      x = a[0],
      v = a.pop();
    if (a.length) {
      let i = 0;
      while (i * 2 + 1 < a.length) {
        let j = i * 2 + 1;
        if (a[j + 1] && this.less(a[j + 1], a[j])) j++;
        if (!this.less(a[j], v)) break;
        a[i] = a[j];
        i = j;
      }
      a[i] = v;
    }
    return x;
  }
}
export const catalog = [
  [
    "list",
    "ls",
    ["-l", "--"],
    "List files in this directory",
    "(?:list|show|display)(?: all| my| the)? (?:files|folders|directory contents)|what is here",
  ],
  [
    "location",
    "pwd",
    [],
    "Show workspace location",
    "where am i|current directory",
  ],
  [
    "enter",
    "cd",
    [],
    "Change working directory",
    "(?:go to|open folder|change directory to) (.+)",
  ],
  [
    "search",
    "find",
    [".", "-name"],
    "Find names or extensions",
    "(?:find|search for|locate)(?: files named)? (.+)",
  ],
  [
    "folder",
    "mkdir",
    ["--"],
    "Create a folder",
    "(?:make|create|new)(?: a)? (?:folder|directory)(?: called| named)? (.+)",
  ],
  [
    "create",
    "touch",
    ["--"],
    "Create an empty file",
    "(?:make|create|new)(?: a)? file(?: called| named)? (.+)",
  ],
  [
    "copy",
    "cp",
    ["-nT", "--"],
    "Copy without overwriting",
    "copy (.+) to (.+)",
  ],
  [
    "move",
    "mv",
    ["-nT", "--"],
    "Move without overwriting",
    "(?:move|rename) (.+) to (.+)",
  ],
  [
    "delete",
    "rm",
    ["--"],
    "Permanently remove one file",
    "(?:remove|delete)(?: file)? (.+)",
  ],
  [
    "preview",
    "head",
    ["-c", "4096", "--"],
    "Read up to 4096 bytes of text",
    "(?:read|preview|view) (.+)",
  ],
  [
    "system",
    "uname",
    ["-srmo"],
    "Inspect operating system",
    "system info(?:rmation)?|show system info",
  ],
  [
    "disk",
    "df",
    ["-h", "."],
    "Check workspace disk usage",
    "(?:show |check )?disk (?:space|usage)",
  ],
  [
    "memory",
    "free",
    ["-h"],
    "Inspect RAM usage",
    "(?:show |check )?(?:memory|ram) usage",
  ],
  [
    "processes",
    "ps",
    ["-u", String(process.getuid?.() ?? 0), "-o", "pid,comm,pcpu,pmem,stat"],
    "Inspect own processes",
    "(?:list|show) processes",
  ],
  [
    "network",
    "interfaces",
    [],
    "Inspect local interfaces",
    "(?:show )?network interfaces",
  ],
  [
    "history",
    "history",
    [],
    "Read redacted activity",
    "(?:show )?(?:command history|history|logs)",
  ],
  [
    "backup",
    "backup",
    [],
    "Snapshot workspace into private storage",
    "backup workspace|back up workspace",
  ],
  ["help", "help", [], "Explain supported commands", "help|explain commands"],
  ["cancel", "cancel", [], "Cancel one Echo job", "cancel job (\\d+)"],
].map(([id, exe, flags, why, re]) => ({
  id,
  exe,
  flags,
  why,
  re,
  risk: [
    "create",
    "folder",
    "copy",
    "move",
    "delete",
    "backup",
    "cancel",
  ].includes(id)
    ? "Confirmation required"
    : "Read only",
  timeout: 5000,
  permission: "local owner",
  platform: "Linux / local demo",
  format: "text",
}));
export function parse(raw, direct = false) {
  if (typeof raw !== "string" || raw.length > 240) throw Error("Invalid input");
  let s = raw
    .trim()
    .replace(/^please +/i, "")
    .replace(/\?$/, "");
  if (!/^[a-z0-9_.* /-]+$/i.test(s)) throw Error("Invalid characters");
  for (let c of catalog) {
    let [cmd, ...rest] = s.split(/ +/);
    let m = direct
      ? cmd === c.exe
        ? [cmd, ...rest]
        : null
      : s.match(new RegExp("^(?:" + c.re + ")$", "i"));
    if (!m) continue;
    let args = m.slice(1),
      id = c.id;
    let count = ["copy", "move"].includes(id)
      ? 2
      : [
            "enter",
            "search",
            "folder",
            "create",
            "delete",
            "preview",
            "cancel",
          ].includes(id)
        ? 1
        : 0;
    if (args.length !== count) throw Error("Check argument count");
    if (id === "search") {
      args[0] = args[0].replace(/^([a-z0-9]+) files$/i, "*.$1");
      if (!/^(?:\*\.)?[a-z0-9_][a-z0-9_.-]{0,63}$/i.test(args[0]))
        throw Error("Specify a name or *.extension");
    } else if (id === "cancel") {
      if (!/^[1-9]\d{0,8}$/.test(args[0])) throw Error("Invalid job");
    } else
      for (let a of args)
        if (!(id === "enter" && a === "/") && !a.split("/").every(valid))
          throw Error("Restricted path");
    return {
      ...c,
      args,
      argv: [c.exe, ...c.flags, ...args],
      confidence: direct ? "Exact command" : "Full pattern match",
    };
  }
  throw Error(
    "Unsupported or incomplete request. Try “list files” or specify a filename.",
  );
}
export const valid = (s) =>
  /^[a-z0-9_][a-z0-9_.-]{0,62}$/i.test(s) &&
  !s.endsWith(".") &&
  !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)|password|secret|credential|token|id_rsa|\.(pem|key|env|pfx)$/i.test(
    s,
  );
export function resolve(root, rel, fresh = false) {
  let p = root;
  if (!rel) return p;
  for (let part of rel.split("/")) {
    if (!valid(part)) throw Error("Restricted path");
    p = path.join(p, part);
    let st = fs.lstatSync(p, { throwIfNoEntry: false });
    if (!st && fresh && p === path.join(root, rel)) return p;
    if (
      !st ||
      st.isSymbolicLink() ||
      (!st.isDirectory() && (!st.isFile() || st.nlink !== 1)) ||
      !fs.realpathSync(p).startsWith(root + path.sep)
    )
      throw Error("Missing or restricted path");
  }
  if (fresh) throw Error("Destination exists. Choose another name.");
  return p;
}
export function policy(root, cwd, c) {
  let dir = resolve(root, cwd);
  if (!fs.statSync(dir).isDirectory()) throw Error("Invalid directory");
  let paths = c.args.map((a, i) =>
    ["search", "cancel"].includes(c.id)
      ? a
      : a === "/"
        ? root
        : resolve(
            root,
            [cwd, a].filter(Boolean).join("/"),
            i === 1 || ["folder", "create"].includes(c.id),
          ),
  );
  if (c.id === "enter" && !fs.statSync(paths[0]).isDirectory())
    throw Error("Expected directory");
  if (
    ["delete", "preview", "copy", "move"].includes(c.id) &&
    !fs.statSync(paths[0]).isFile()
  )
    throw Error("Expected regular file");
  if (c.id === "preview" && !/\.(md|txt|csv|json|log)$/i.test(paths[0]))
    throw Error("Text formats only");
  return { dir, paths };
}
export class Tickets {
  map = new Map();
  issue(key) {
    let t = randomUUID();
    this.map.set(t, { key, end: Date.now() + 30000 });
    if (this.map.size > 128) this.map.delete(this.map.keys().next().value);
    return t;
  }
  use(t, key) {
    let v = this.map.get(t);
    this.map.delete(t);
    if (!v || v.key !== key || v.end <= Date.now())
      throw Error("Invalid or expired confirmation");
  }
}
