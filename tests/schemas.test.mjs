import test from "node:test";
import { json, validate } from "../lib/core.mjs";
import assert from "node:assert/strict";
test("config contracts and evidence", () => {
  for (let key of ["adapters", "budgets", "overlap", "models", "routing"])
    validate(key, json(key + ".config.json"));
  validate("registry", json("registry/skills.json"));
  assert.throws(() => validate("evidence", { passed: true }));
  let models = json("models.config.json");
  models.harnesses.cursor.model = "auto";
  assert.throws(() => validate("models", models));
});
