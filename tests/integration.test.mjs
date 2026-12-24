import test from "node:test";
import assert from "node:assert/strict";
import { route } from "../lib/routing.mjs";
import { skills, read, yaml } from "../lib/core.mjs";
import { sources } from "../lib/provenance.mjs";
test("explicit dispatch and resource ownership", () => {
  for (let s of skills()) assert.equal(route("$" + s.name).skill, s.name);
  for (let s of sources())
    for (let f of s.imports) assert(read(f.destination).trim());
});
test("explicit scope takes precedence over workflow hint", () => {
  assert.equal(route("Plan only: $ac-tdd").skill, "ac-design");
  assert.equal(route("Review only: $ac-finish").mode, "review");
  assert.equal(route("Do not modify files. $ac-refactor").mode, "read");
});

test("verification runs on pull requests and the resulting main commit", () => {
  for (const name of ["ci", "compatibility"]) {
    const { on } = yaml(read(".github/workflows/" + name + ".yml"));
    assert(Object.hasOwn(on, "pull_request"));
    assert(Object.hasOwn(on, "workflow_dispatch"));
    assert.deepEqual(on.push, { branches: ["main"] });
  }
});

test("the protected macOS job requires Darwin and the full verification suite", () => {
  const job = yaml(read(".github/workflows/compatibility.yml")).jobs.platform;
  assert.match(job.strategy.matrix.os, /"macos-latest"/);
  assert.match(job["runs-on"], /macos-26-intel/);
  assert(!job["continue-on-error"] && !job.if);
  const mac = job.steps.find((s) => s.if === "matrix.os == 'macos-latest'");
  assert.match(mac.run, /uname -s.*Darwin/);
  assert(!mac["continue-on-error"]);
  for (const command of ["npm ci --ignore-scripts", "npm run verify"]) {
    assert(job.steps.some((s) => s.run === command && !s.if && !s["continue-on-error"]));
  }
});
