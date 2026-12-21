import assert from "node:assert/strict";
import { hash, json, read, skills } from "../lib/core.mjs";
import { router } from "../lib/routing.mjs";
import { check, compile } from "../lib/adapters.mjs";
import fs from "node:fs";
assert(
  !fs.existsSync("registry/pending.json"),
  "Resolve all pending upstream dispositions",
);
assert.equal(read("AGENTS.md"), router());
for (let alias of ["CLAUDE.md", ".cursorrules"])
  assert.equal(fs.readlinkSync(alias), "AGENTS.md");
assert.deepEqual(
  json("registry/skills.json"),
  skills().map(({ name, description }) => ({ name, description })),
);
assert.equal(json("registry/principles.json").length, 24);
assert.equal(json("registry/upstream-mapping.json").length, 22);
check("dist", compile());
assert.equal(
  read("registry/minimal.sha256").trim(),
  hash(
    JSON.stringify(
      Object.fromEntries(
        Object.entries(compile()).filter(([k]) =>
          k.startsWith("codex/skills/"),
        ),
      ),
    ),
  ),
  "Refresh registry/minimal.sha256 using node scripts/minimal-digest.mjs",
);
