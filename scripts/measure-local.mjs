// Isolated native clients and a preinstalled model only. No fallback or automatic downloads.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const host = process.argv[2];
assert(["claude", "grok", "opencode"].includes(host));
const response = await fetch("http://127.0.0.1:11434/api/tags", {
  redirect: "error",
  signal: AbortSignal.timeout(5000),
});
assert(response.ok);
const models = await response.json();
assert(
  models.models.some(
    (m) => m.name === "qwen3.5:9b" && !m.remote_model && !m.remote_host,
  ),
  "Local qwen3.5:9b required",
);
fs.mkdirSync(".tmp", { recursive: true });
const dir = fs.mkdtempSync(".tmp/benchmark-" + host + "-");
console.log("Reports in", dir);
const run = (file, args) =>
  spawnSync(process.execPath, ["scripts/" + file + ".mjs", ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
for (const key of [
  "direct",
  "auto",
  "strict",
  ...Array.from({ length: 16 }, (_, i) => "m" + i),
]) {
  const result = run("native-transport", [host, key]);
  if (result.error) throw result.error;
  assert(result.stdout, host + " " + key + " did not complete");
  const r = JSON.parse(result.stdout);
  assert(r.mode === key && r.unchanged && r.exitCode === 0);
  fs.writeFileSync(path.join(dir, key + ".report"), result.stdout, {
    flag: "wx",
  });
  // Keep every misclassification in the denominator. The aggregate decides pass/fail.
  console.log(
    key,
    r.results
      ? r.results.filter((x) => x.correct).length + "/10"
      : result.status === 0
        ? "pass"
        : "fail",
  );
}
const record = run("record-behavior", [host, dir]);
if (record.stdout)
  fs.writeFileSync(path.join(dir, "record.json"), record.stdout, {
    flag: "wx",
  });
process.exitCode = record.status ?? 1;
