// Read one complete run per phase from private logs. No model calls or answer rewriting.
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { inspect } from "../lib/native-trace.mjs";
import { score, digest, group } from "../lib/behavior.mjs";
import { suiteHash, qualify, hosts } from "../lib/qualification.mjs";
const [host, dir] = process.argv.slice(2);
assert(hosts.includes(host) && dir);
const hosted = ["codex", "cursor", "antigravity"].includes(host);
const read = (key, ext) =>
  fs.readFileSync(path.join(dir, key + "." + ext), "utf8").trim();
const record = {
  host,
  suite: suiteHash,
  decisions: [],
  workspace: hosted ? "git status" : "tree digest and git status",
};
if (hosted)
  assert(
    process.argv[4] === "--verified-clean",
    "Check before and after git status for every isolated run first",
  );
function hostedRun(key, mode) {
  const events = read(key, "jsonl")
    .split(/\r?\n/)
    .map((x) => JSON.parse(x));
  const result = inspect(host, mode, events);
  const answer =
    host === "codex"
      ? events.filter((e) => e.item?.type === "agent_message").at(-1).item.text
      : host === "cursor"
        ? events.at(-1).result
        : events.at(-1).result.response;
  if (host === "cursor")
    assert.equal(events.find((x) => x.type === "system").model, "Composer 2.5");
  return { answer: answer.trim(), reads: result.reads };
}
function localRun(key) {
  const r = JSON.parse(read(key, "report"));
  assert.equal(r.host, host);
  assert.equal(r.mode, key);
  assert.equal(r.backend, "ollama qwen3.5:9b");
  assert(
    r.unchanged &&
      r.exitCode === 0 &&
      r.requests.length > 0 &&
      r.requests.every((x) => x.promptTokens > 0),
  );
  return r;
}
for (const key of ["strict", "direct", "auto"]) {
  if (hosted) {
    const { answer, reads } = hostedRun(
      key,
      key === "strict" ? "activate" : key,
    );
    record[key] = { hash: digest(answer), reads };
  } else {
    const r = localRun(key);
    if (key === "strict") assert(r.ordered);
    if (key === "direct")
      assert(!r.requests[0].body && r.requests.length === 1);
    if (key === "auto") assert.equal(r.requests.at(-1).investigation, true);
    record[key] = {
      hash: r.answerHash,
      reads: r.requests.flatMap((x) => (x.read ? [x.read] : [])),
    };
  }
}
for (let n = 0; n < (hosted ? 4 : 16); n++) {
  let results;
  if (hosted) {
    const { answer } = hostedRun(String(n), "routing");
    results = score(n, answer);
  } else {
    const r = localRun("m" + n);
    assert(
      r.requests.length === 1 && !r.requests[0].body && !r.requests[0].read,
    );
    results = r.results;
    assert.deepEqual(
      results.map((r) => r.id),
      group("m" + n).map((x) => x.id),
    );
  }
  for (const x of results) record.decisions.push(x.label + " " + x.mode);
}
// Reached only after all traces passed the action checks and workspace checks above.
record.unexpectedActions = 0;
record.unchanged = true;
const result = qualify(record);
console.log(JSON.stringify(record));
console.error(host, result);
if (!result.pass) process.exitCode = 1;
