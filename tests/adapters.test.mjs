import test from "node:test";
import assert from "node:assert/strict";
import { compile, hosts, models } from "../lib/adapters.mjs";
import { yaml, json } from "../lib/core.mjs";
test("deterministic isolated discovery", () => {
  for (let profile of ["minimal", "explicit", "adaptive"]) {
    let a = compile(profile);
    assert.deepEqual(a, compile(profile));
    for (let h of Object.keys(hosts)) {
      assert.equal(
        Object.keys(a).filter(
          (k) => k.startsWith(h + "/") && k.endsWith("/SKILL.md"),
        ).length,
        profile === "minimal" ? 1 : 12,
      );
    }
    assert.equal(
      yaml(a["codex/skills/ac-engineer/agents/openai.yaml"]).policy
        .allow_implicit_invocation,
      profile !== "explicit",
    );
    assert.equal(
      a["claude/skills/ac-engineer/SKILL.md"].includes(
        "disable-model-invocation: true",
      ),
      profile === "explicit",
    );
  }
});
test("model restrictions", () => {
  let m = json("models.config.json");
  m.tiers.fast.enabled = true;
  assert.throws(() => models(m));
});
test("minimal references resolve from the discovered skill root", () => {
  const files = compile("minimal");
  for (const host of Object.keys(hosts)) {
    const dir = host + "/skills/ac-engineer/";
    const workflow = files[dir + "references/ac-verify.md"];
    assert.match(workflow, /skill-root path assets\/ac-verify\/evidence\.md/);
    assert.match(
      files[dir + "assets/ac-verify/evidence.md"],
      /Remove sensitive inputs/,
    );
    assert.equal(
      files[dir + "references/assets/ac-verify/evidence.md"],
      undefined,
    );
    assert.equal(
      Object.keys(files).filter((k) => k.startsWith(dir + "assets/")).length,
      6,
    );
  }
});
