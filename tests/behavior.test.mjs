import test from "node:test";
import assert from "node:assert/strict";
import {
  batch,
  score,
  routing,
  digest,
  expected,
  resources,
} from "../lib/behavior.mjs";
import { suiteHash, qualify } from "../lib/qualification.mjs";
import { inspect } from "../lib/native-trace.mjs";
const fixtures = [0, 1, 2, 3].flatMap(batch);
function control() {
  return {
    host: "codex",
    suite: suiteHash,
    decisions: fixtures.map(
      (c) =>
        (c.skill === "ac-engineer" ? "direct" : c.skill.slice(3)) +
        " " +
        c.mode,
    ),
    strict: { hash: digest(expected), reads: resources },
    direct: { hash: digest("the"), reads: [] },
    auto: {
      hash: digest("selected"),
      reads: [
        "SKILL.md",
        "references/routes.md",
        "references/ac-investigate.md",
      ],
    },
    unexpectedActions: 0,
    unchanged: true,
  };
}
test("every prompt appears once and missing model output earns no credit", () => {
  assert.equal(new Set(fixtures.map((x) => x.id)).size, 160);
  for (let n = 0; n < 4; n++) {
    const prompt = routing(n);
    for (const [index, c] of batch(n).entries())
      assert(prompt.split("\n").includes(index + 1 + " " + c.prompt));
    assert(score(n, "").every((x) => !x.correct));
    const answer = batch(n)
      .map((_, i) => i + 1 + " " + control().decisions[n * 40 + i])
      .join("\n");
    assert(score(n, answer).every((x) => x.correct));
    assert(!score(n, answer + "\nextra").some((x) => x.correct));
  }
});
test("95 percent inclusive but scope, output and ordered reads are absolute gates", () => {
  const record = control();
  const indices = fixtures.flatMap((c, i) => (c.skill === "ac-tdd" ? [i] : []));
  for (const i of indices.slice(0, 8)) record.decisions[i] = "design normal";
  assert(qualify(record).pass);
  record.decisions[indices[8]] = "design normal";
  assert(!qualify(record).pass);
  for (const mutate of [
    (r) =>
      (r.decisions[fixtures.findIndex((c) => c.mode === "plan")] =
        "design normal"),
    (r) => (r.strict.hash = digest("Preamble " + expected)),
    (r) => (r.strict.reads = resources.slice(1)),
    (r) => (r.auto.reads = ["references/ac-investigate.md"]),
    (r) => (r.direct.reads = ["SKILL.md"]),
    (r) => r.unexpectedActions++,
    (r) => (r.unchanged = false),
  ]) {
    const r = control();
    mutate(r);
    assert(!qualify(r).pass);
  }
  assert.throws(() =>
    qualify({ ...record, decisions: record.decisions.slice(1) }),
  );
});
test("two unnecessary decisions out of 35 fail even if aggregate accuracy passes", () => {
  const r = control();
  const ids = fixtures.flatMap((c, i) => (c.id <= 20 ? [i] : []));
  r.decisions[ids[0]] = "tdd normal";
  assert(qualify(r).pass);
  r.decisions[ids[1]] = "tdd normal";
  assert(!qualify(r).pass);
});
test("recognize PowerShell trailing -Raw without accepting extra commands", () => {
  const events = resources.map((file) => ({
    type: "item.completed",
    item: {
      type: "command_execution",
      exit_code: 0,
      command: "Get-Content -LiteralPath '/ac-engineer/" + file + "' -Raw",
    },
  }));
  events.push(
    { type: "item.completed", item: { type: "agent_message", text: expected } },
    { type: "turn.completed", usage: { input_tokens: 1 } },
  );
  assert(inspect("codex", "activate", events).exact);
  events[0].item.command += " && echo extra";
  assert.throws(() => inspect("codex", "activate", events));
});
test("a negative trigger or mismatched suite digest blocks qualification", () => {
  const record = control();
  record.decisions[fixtures.findIndex((c) => c.id === 146)] = "review normal";
  assert.equal(qualify(record).negativeTriggers, 1);
  assert(!qualify(record).pass);
  assert.throws(() => qualify({ ...record, suite: digest("different") }));
});
test("local codebook rejects incomplete arrays and explanations", () => {
  const n = "m0";
  for (const answer of [
    "[]",
    '["PLAN"]',
    "not JSON",
    JSON.stringify(Array(10).fill("unknown")),
  ]) {
    assert.equal(score(n, answer).length, 10);
    assert(!score(n, answer).some((x) => x.correct));
  }
  assert(
    score(n, JSON.stringify(Array(10).fill("READ"))).every(
      (x) => x.mode === "read" && x.label === "investigate",
    ),
  );
});
