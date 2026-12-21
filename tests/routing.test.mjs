import test from "node:test";
import assert from "node:assert/strict";
import { route, router } from "../lib/routing.mjs";
import { read } from "../lib/core.mjs";
test("route index and explicit scope", () => {
  assert.equal(router(), read("AGENTS.md"));
  assert.equal(route("why did it fail").mode, "read");
  assert.equal(route("plan only: implement").mode, "plan");
  assert.equal(route("$ac-verify feature").skill, "ac-verify");
});
