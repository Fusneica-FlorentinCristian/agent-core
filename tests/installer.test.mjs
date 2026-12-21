import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
function setup(t) {
  let root = fs.mkdtempSync(path.join(os.tmpdir(), "ac-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const run = (action, ...args) =>
    spawnSync(
      process.execPath,
      ["scripts/" + action + ".mjs", "--sandbox", root, ...args],
      { encoding: "utf8" },
    );
  return { root, run, p: path.join(root, ".agents/skills/ac-engineer") };
}
test("dry run, repair, idempotency, uninstall", (t) => {
  let { root, p, run } = setup(t);
  assert.equal(run("install", "--dry-run").status, 0);
  assert.deepEqual(fs.readdirSync(root), []);
  let first = run("install");
  assert.equal(first.status, 0, first.stderr);
  assert.equal(JSON.parse(run("install").stdout).changes, 0);
  fs.unlinkSync(p);
  assert.notEqual(run("doctor").status, 0);
  assert.equal(run("install", "--repair").status, 0);
  assert.equal(run("doctor").status, 0);
  assert.equal(run("uninstall").status, 0);
  assert(!fs.existsSync(p));
});
test("unmanaged and replaced entries survive", (t) => {
  let { p, run } = setup(t);
  assert.equal(run("install").status, 0);
  fs.unlinkSync(p);
  fs.writeFileSync(p, "mine");
  for (let a of ["uninstall", "install", "doctor"])
    assert.notEqual(run(a).status, 0);
  assert.equal(fs.readFileSync(p, "utf8"), "mine");
});
test("foreign directory link blocks setup", (t) => {
  let { root, run } = setup(t);
  fs.symlinkSync(root, path.join(root, ".agents"), "junction");
  assert.notEqual(run("install").status, 0);
});

test("unrecognized switches never change state", (t) => {
  let { root, run } = setup(t);
  assert.notEqual(run("install", "--dryrun").status, 0);
  assert.deepEqual(fs.readdirSync(root), []);
});
test("explicit profile resolves all workflows", (t) => {
  let { run, p } = setup(t);
  let r = run("install", "--profile", "explicit");
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).paths.length, 24);
  assert.match(
    fs.readFileSync(path.join(p, "agents/openai.yaml"), "utf8"),
    /allow_implicit_invocation: false/,
  );
  assert.equal(run("uninstall").status, 0);
});
test("a late conflict blocks all link changes", (t) => {
  let { root, run, p } = setup(t);
  let target = path.join(root, ".claude/skills/ac-engineer");
  fs.mkdirSync(target, { recursive: true });
  assert.notEqual(run("install").status, 0);
  assert(!fs.existsSync(p));
  assert(fs.existsSync(target));
});

test("project cannot shadow an inherited dispatcher", (t) => {
  const { root } = setup(t);
  fs.mkdirSync(path.join(root, ".agents/skills/ac-engineer"), {
    recursive: true,
  });
  const project = path.join(root, "repo");
  fs.mkdirSync(project);
  const result = spawnSync(
    process.execPath,
    ["scripts/install.mjs", "--project", project],
    { encoding: "utf8" },
  );
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Existing inherited skill/);
  assert.deepEqual(fs.readdirSync(project), []);
});
