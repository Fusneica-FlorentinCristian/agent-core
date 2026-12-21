import { sources } from "../lib/provenance.mjs";
import { inspect } from "../lib/upstream.mjs";
import { has, arg, write } from "../lib/core.mjs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
let all = sources(),
  id = arg("source", "all");
let rows = all.filter((s) => id === "all" || s.id === id);
assert(rows.length, "Unknown source");
if (has("offline"))
  execFileSync(process.execPath, ["--test", "tests/upstream.test.mjs"], {
    stdio: "inherit",
  });
else {
  let changes = [];
  for (let row of rows)
    changes.push(...(await inspect(row, has("verify-lock"))));
  console.log(JSON.stringify({ checked: rows.length, changes }, null, 2));
  if (has("prepare-pr") && !has("dry-run") && changes.length)
    write(".tmp/proposal/changes.json", changes);
}
