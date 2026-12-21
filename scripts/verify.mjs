import { execFileSync } from "node:child_process";
import { read, yaml } from "../lib/core.mjs";
import assert from "node:assert/strict";
for (let name of ["ci", "autoupdate", "compatibility", "release"]) {
  let wf = yaml(read(".github/workflows/" + name + ".yml"));
  assert(wf.jobs && wf.permissions.contents === "read");
  for (let job of Object.values(wf.jobs))
    for (let step of job.steps)
      if (step.uses) assert.match(step.uses, /@[a-f0-9]{40}$/);
}
for (let task of [
  "check-structure",
  "check-sources",
  "check-budgets",
  "check-overlap",
  "check-models",
  "build-adapters",
  "check-generated",
  "evaluate-routing",
  "check-qualification",
  "evaluate-skills",
]) {
  execFileSync(process.execPath, ["scripts/" + task + ".mjs"], {
    stdio: "inherit",
  });
}
execFileSync(process.execPath, ["--test"], { stdio: "inherit" });
const output = execFileSync(
  process.execPath,
  ["node_modules/skills/bin/cli.mjs", "add", "./", "--list"],
  {
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1", DISABLE_TELEMETRY: "1" },
  },
);
assert.match(output.replace(/\x1b\[[0-9;]*m/g, ""), /Found 12 skills/);
console.log("Portable CLI found exactly 12 skills");
