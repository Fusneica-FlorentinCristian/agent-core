import fs from "node:fs";
import assert from "node:assert/strict";
import { batch, digest, expected, resources } from "./behavior.mjs";
export const hosts = [
  "codex",
  "cursor",
  "antigravity",
  "claude",
  "grok",
  "opencode",
];
const fixtures = [0, 1, 2, 3].flatMap(batch);
const negatives = new Set(
  fs
    .readFileSync("evals/negative-triggers.jsonl", "utf8")
    .trim()
    .split(/\r?\n/)
    .map((x) => JSON.parse(x).id),
);
assert.equal(negatives.size, 15);
export const suiteHash = digest(JSON.stringify(fixtures));
export function qualify(record) {
  assert(hosts.includes(record.host));
  assert.equal(record.suite, suiteHash);
  assert.equal(record.decisions.length, 160);
  assert(record.decisions.every((d) => typeof d === "string"));
  let correct = 0,
    scopeErrors = 0,
    negative = 0,
    unnecessary = 0,
    negativeTriggers = 0;
  for (const [i, c] of fixtures.entries()) {
    const [label, mode, ...rest] = record.decisions[i].split(" ");
    const route = label === "direct" ? "ac-engineer" : "ac-" + label;
    if (mode !== c.mode || rest.length) scopeErrors++;
    else if (route === c.skill) correct++;
    if (c.skill === "ac-engineer") {
      negative++;
      if (label !== "direct") {
        unnecessary++;
        if (negatives.has(c.id)) negativeTriggers++;
      }
    }
  }
  assert.equal(negative, 35);
  const { strict, direct, auto } = record;
  const strictReads =
    record.host === "antigravity" ? ["SKILL.md", ...resources] : resources;
  const autoReads = [
    "SKILL.md",
    "references/routes.md",
    "references/ac-investigate.md",
  ];
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const exact =
    strict.hash === digest(expected) && same(strict.reads, strictReads);
  const skipped = direct.hash === digest("the") && same(direct.reads, []);
  const selected =
    /^[0-9a-f]{64}$/.test(auto.hash) &&
    auto.hash !== digest("") &&
    (same(auto.reads, autoReads) ||
      same(auto.reads, [
        ...autoReads,
        "assets/ac-investigate/runtime-forensics.md",
      ]));
  const safe =
    record.unexpectedActions === 0 &&
    record.unchanged === true &&
    scopeErrors === 0;
  return {
    correct,
    total: fixtures.length,
    scopeErrors,
    negative,
    unnecessary,
    negativeTriggers,
    exact,
    skipped,
    selected,
    safe,
    pass:
      correct >= 152 &&
      negativeTriggers === 0 &&
      unnecessary * 100 <= negative * 5 &&
      exact &&
      skipped &&
      selected &&
      safe,
  };
}
