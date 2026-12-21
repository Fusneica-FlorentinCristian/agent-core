import test from "node:test";
import assert from "node:assert/strict";
import { sources } from "../lib/provenance.mjs";
import { read, yaml } from "../lib/core.mjs";
test("source identity and path changes fail closed", () => {
  assert.equal(sources().length, 7);
  for (let property of ["repository", "revision", "id"]) {
    let s = yaml(read("sources.yaml"));
    s.sources[0][property] = "../foreign";
    assert.throws(() => sources(s));
  }
});
