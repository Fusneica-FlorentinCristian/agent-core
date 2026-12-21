import test from "node:test";
import assert from "node:assert/strict";
import { budget, overlap } from "../lib/quality.mjs";
test("hard caps", () => {
  budget("a\n".repeat(149), "router");
  assert.throws(() => budget("a\n".repeat(150), "router"));
  assert.throws(() => budget(" hello".repeat(1501), "skill"));
});
test("duplicates", () => {
  let a = { body: "identical workflow", description: "foo" };
  assert.throws(() => overlap([a, a]));
});
