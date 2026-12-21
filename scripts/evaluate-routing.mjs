import { read } from "../lib/core.mjs";
import { route } from "../lib/routing.mjs";
import assert from "node:assert/strict";
let ids = new Set();
for (let suite of ["routing", "conflicts", "negative-triggers"])
  for (let line of read("evals/" + suite + ".jsonl")
    .trim()
    .split("\n")) {
    let { id, prompt, skill, mode } = JSON.parse(line);
    assert.deepEqual(route(prompt), { skill, mode }, prompt);
    ids.add(id);
  }
assert.equal(ids.size, 160);
console.log(ids.size, "routing fixture cases passed");
