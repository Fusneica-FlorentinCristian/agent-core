import test from "node:test";
import assert from "node:assert/strict";
import { inspect } from "../lib/native-trace.mjs";
test("reject empty success, denied actions and answers without tool evidence", () => {
  const result = {
    status: "SUCCESS",
    usage: { input_tokens: 100 },
    response: "READY",
  };
  const run = () => inspect("antigravity", "plain", [{ result }]);
  assert.equal(run().input, 100);
  result.denied_actions = [{ action: "read_file" }];
  assert.throws(run, /Denied action/);
  delete result.denied_actions;
  result.response = "";
  assert.throws(run, /Wrong answer/);
  result.response = "Remove sensitive inputs from durable records.";
  assert.throws(() => inspect("antigravity", "activate", [{ result }]));
});
import fs from "node:fs";
const rows = (file) =>
  fs
    .readFileSync("docs/evidence/" + file + ".jsonl", "utf8")
    .trim()
    .split(/\r?\n/)
    .map((line) => JSON.parse(line));
test("recorded native observations cover all six clients and keep resources lazy", () => {
  const hosted = rows("native-traces"),
    startup = rows("local-startup"),
    matrix = rows("native-transport");
  assert.equal(hosted.length, 6);
  assert.equal(startup.length, 3);
  assert.equal(matrix.length, 9);
  for (const host of ["codex", "cursor", "antigravity"]) {
    const pair = hosted.filter((r) => r.host === host);
    assert.deepEqual(
      pair.map((r) => r.mode),
      ["plain", "activate"],
    );
    assert(pair.every((r) => r.input > 0 && r.endsWithExpected));
    assert.equal(pair[0].reads.length, 0);
    assert.deepEqual(pair[1].reads.slice(-3), [
      "references/routes.md",
      "references/ac-verify.md",
      "assets/ac-verify/evidence.md",
    ]);
  }
  for (const host of ["claude", "grok", "opencode"]) {
    const local = startup.find((r) => r.host === host);
    assert(local.ready && local.promptTokens > 0 && local.exitCode === 0);
    const runs = matrix.filter((r) => r.host === host);
    assert.deepEqual(
      runs.map((r) => r.mode),
      ["off", "plain", "activate"],
    );
    assert(runs.every((r) => r.exitCode === 0 && r.unchanged));
    const [off, plain, active] = runs;
    assert.equal(off.requests[0].metadata, false);
    assert.equal(plain.requests[0].metadata, true);
    for (const key of ["body", "index", "workflow", "evidence"]) {
      for (const run of [off, plain, local])
        assert.equal(run.requests[0][key], false);
      assert.equal(active.requests.at(-1)[key], true);
    }
  }
});
