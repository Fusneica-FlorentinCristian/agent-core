import fs from "node:fs";
import assert from "node:assert/strict";
import { hosts, qualify } from "../lib/qualification.mjs";
const records = JSON.parse(
  fs.readFileSync(process.argv[2] ?? "docs/evidence/behavior.json", "utf8"),
);
assert.deepEqual(records.map((x) => x.host).sort(), [...hosts].sort());
for (const record of records) {
  const result = qualify(record);
  console.log(record.host, result);
  if (!result.pass) process.exitCode = 1;
}
