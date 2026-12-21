import test from "node:test";
import assert from "node:assert/strict";
import { parse, read } from "../lib/core.mjs";
let t = read("templates/skill.md.txt");
test("portable contract", () => {
  assert.equal(parse("ac-example", t).name, "ac-example");
  for (let bad of [
    t.replace("description", "desc"),
    t.replace("ac-example", "example"),
    t.replace("metadata:", "metadata: ["),
    t.replace("ac-example", "ac-other"),
  ])
    assert.throws(() => parse("ac-example", bad));
});
