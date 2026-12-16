import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { resolve, valid, catalog, policy } from "./core.js";
export const linux = process.platform === "linux";
export function child(
  exe,
  args,
  cwd,
  emit,
  signal,
  timeout = 5000,
  limit = 65536,
  input = null,
) {
  return new Promise((done) => {
    let out = "",
      err = "",
      reason = "",
      bytes = 0;
    let p = spawn(exe, args, {
      cwd,
      shell: false,
      detached: linux,
      windowsHide: true,
      env: {
        PATH: "/usr/bin:/bin",
        LANG: "C.UTF-8",
        SystemRoot: process.env.SystemRoot,
        PYTHONUTF8: "1",
      },
    });
    function stop(msg) {
      if (reason) return;
      reason = msg;
      if (p.pid)
        try {
          linux ? process.kill(-p.pid, "SIGKILL") : p.kill();
        } catch {}
    }
    let cancel = () => stop("Cancelled"),
      timer = setTimeout(() => stop("Timeout"), timeout);
    signal?.addEventListener("abort", cancel);
    p.stdin.on("error", () => {});
    p.stdin.end(input);
    for (let [stream, type] of [
      [p.stdout, "stdout"],
      [p.stderr, "stderr"],
    ])
      stream.on("data", (b) => {
        if (reason) return;
        bytes += b.length;
        if (bytes > limit) return stop("Output limit");
        if (type === "stdout") out += b;
        else err += b;
        emit?.({ [type]: String(b) });
      });
    p.on("error", () => stop("Executable unavailable"));
    p.on("close", (code) => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
      done({ out, err: reason || err, code: reason ? 1 : (code ?? 1) });
    });
  });
}
export async function helper(mode, input) {
  let r = await child(
    path.resolve(linux ? ".venv/bin/python" : ".venv/Scripts/python.exe"),
    ["helper.py", mode],
    process.cwd(),
    null,
    null,
    30000,
    512000,
    input,
  );
  if (r.code)
    throw Error("Local " + mode + " unavailable. Check setup and model.");
  return r.out.trim();
}
export function files(root, cwd = "", deep = false) {
  let result = [];
  function scan(rel) {
    for (let name of fs.readdirSync(resolve(root, rel))) {
      if (result.length >= 1000) throw Error("Workspace entry limit");
      if (!valid(name)) throw Error("Restricted workspace entry");
      let f = [rel, name].filter(Boolean).join("/"),
        s = fs.statSync(resolve(root, f));
      result.push({
        name,
        path: f,
        folder: s.isDirectory(),
        size: s.size,
        modified: s.mtime,
      });
      if (deep && s.isDirectory()) scan(f);
    }
  }
  scan(cwd);
  return result;
}
export async function execute(root, cwd, c, emit, signal, history, cancel) {
  let {
      dir,
      paths: [a, b],
    } = policy(root, cwd, c),
    value = "",
    next;
  let list = files(root, cwd, true);
  if (
    linux &&
    !["enter", "backup", "history", "cancel", "network", "help"].includes(c.id)
  )
    return child(
      "/usr/bin/" + c.exe,
      c.argv.slice(1),
      dir,
      emit,
      signal,
      c.timeout,
    );
  switch (c.id) {
    case "list":
      value = list
        .filter((x) => path.dirname(x.path) === (cwd || "."))
        .map((x) => x.name + (x.folder ? "/" : ""))
        .join("\n");
      break;
    case "location":
      value = "/" + cwd;
      break;
    case "enter":
      next = a === root ? "" : [cwd, c.args[0]].filter(Boolean).join("/");
      value = "/" + next;
      break;
    case "folder":
      fs.mkdirSync(a);
      break;
    case "create":
      fs.closeSync(fs.openSync(a, "wx"));
      break;
    case "copy":
    case "move":
      fs.copyFileSync(a, b, fs.constants.COPYFILE_EXCL);
      if (c.id === "move") fs.unlinkSync(a);
      break;
    case "delete":
      fs.unlinkSync(a);
      break;
    case "preview": {
      let buf = Buffer.alloc(4096),
        fd = fs.openSync(a, "r");
      try {
        value = buf.subarray(0, fs.readSync(fd, buf)).toString();
      } finally {
        fs.closeSync(fd);
      }
      break;
    }
    case "search":
      value = list
        .filter((x) =>
          a.startsWith("*.") ? x.name.endsWith(a.slice(1)) : x.name === a,
        )
        .map((x) => x.path)
        .join("\n");
      break;
    case "backup":
      files(root, "", true);
      value = "snapshot-" + Date.now();
      fs.cpSync(root, path.join(root, "..", value), {
        recursive: true,
        force: false,
        errorOnExist: true,
      });
      break;
    case "system":
      value = os.type() + " " + os.release() + " " + os.arch();
      break;
    case "memory":
      value = os.freemem() + " free / " + os.totalmem() + " bytes";
      break;
    case "disk": {
      let d = fs.statfsSync(dir);
      value = d.bavail * d.bsize + " bytes available";
      break;
    }
    case "network":
      value = Object.keys(os.networkInterfaces());
      break;
    case "processes":
      value = JSON.parse(await helper("metrics")).rows;
      break;
    case "history":
      value = history().slice(0, 30);
      break;
    case "help":
      value = catalog.map((x) => x.exe + "  " + x.why).join("\n");
      break;
    case "cancel":
      value = cancel(+a);
      break;
    default:
      throw Error("Denied");
  }
  let out = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  if (Buffer.byteLength(out) > 65536) throw Error("Output limit");
  emit({ stdout: out });
  return { out, code: 0, err: "", next };
}
