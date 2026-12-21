import test from "node:test";
import assert from "node:assert/strict";
import { route } from "../lib/routing.mjs";
import { skills, read } from "../lib/core.mjs";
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
