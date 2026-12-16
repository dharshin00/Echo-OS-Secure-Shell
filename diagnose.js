import fs from "node:fs";
import os from "node:os";
import { helper, linux } from "./engine.js";
console.log({
  runtime: process.version,
  system: os.version(),
  processor: os.cpus()[0].model,
  linux,
  model: fs.existsSync("vosk-model-small-en-us-0.15/am/final.mdl"),
  ui: fs.existsSync("public/app.js"),
  microphone: "Check on demand via Voice assistant",
});
try {
  console.log("Visible processes", JSON.parse(await helper("metrics")).count);
} catch (e) {
  console.error(e.message);
}
