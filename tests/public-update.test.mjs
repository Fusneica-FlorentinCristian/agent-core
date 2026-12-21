import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { verifyHead } from "../lib/public-update.mjs";
import { promote } from "../lib/promote.mjs";
import { compile } from "../lib/adapters.mjs";
const sha = "a".repeat(40),
  head = "b".repeat(40);
test("require signed merged tree, ancestry and all four trusted checks", async () => {
  const commit = { tree: { sha: "tree" }, verification: { verified: true } };
  const runs = [
    "verify",
    "source-integrity",
    "platform (macos-latest)",
    "platform (windows-latest)",
  ].map((name) => ({
    name,
    head_sha: head,
    app: { id: 15368 },
    status: "completed",
    conclusion: "success",
  }));
  const api = async (p) =>
    p.startsWith("compare")
      ? { status: "ahead" }
      : p.endsWith("pulls")
        ? [
            {
              merged_at: true,
              base: { ref: "main", repo: { id: 1505114075 } },
              merge_commit_sha: sha,
              head: { sha: head },
            },
          ]
        : p.includes("check-runs")
          ? { check_runs: runs }
          : { sha, commit };
  assert.equal(await verifyHead(api, head), sha);
  await assert.rejects(
    verifyHead(
      (p) => (p.startsWith("compare") ? { status: "behind" } : api(p)),
      head,
    ),
  );
  await assert.rejects(
    verifyHead((p) =>
      p === "commits/" + head ? { commit: { tree: { sha: "other" } } } : api(p),
    ),
  );
  runs[0].app.id = 1;
  await assert.rejects(verifyHead(api));
  runs[0].app.id = 15368;
  runs[0].conclusion = "failure";
  await assert.rejects(verifyHead(api));
  commit.verification.verified = false;
  await assert.rejects(verifyHead(api, sha));
});
test("shared upgrade, no-op, collision and local drift", (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "ac-upgrade-"));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  execFileSync(process.execPath, ["scripts/install.mjs", "--sandbox", home]);
  const out = Object.fromEntries(
    Object.entries(compile()).filter(([k]) => k.startsWith("codex/skills/")),
  );
  const receipt = () =>
    JSON.parse(
      fs.readFileSync(path.join(home, ".config/agent-core/public.json")),
    );
  const a = path.join(home, ".agents/skills/ac-engineer"),
    b = path.join(home, ".claude/skills/ac-engineer");
  const first = fs.realpathSync(a);
  promote(home, sha, out, null);
  promote(home, sha, null, receipt());
  assert.equal(fs.realpathSync(a), first);
  const conflict = path.join(home, ".cursor/skills/ac-engineer");
  fs.mkdirSync(conflict, { recursive: true });
  out["codex/skills/ac-engineer/SKILL.md"] += "\\nUpdated";
  assert.throws(() => promote(home, head, out, receipt()), /Conflicting/);
  assert.equal(fs.realpathSync(a), first);
  fs.rmdirSync(conflict);
  promote(home, head, out, receipt());
  assert.notEqual(fs.realpathSync(a), first);
  assert.equal(fs.realpathSync(a), fs.realpathSync(b));
  fs.appendFileSync(path.join(a, "SKILL.md"), "local");
  assert.throws(() => promote(home, head, null, receipt()), /drift/);
});
import { isolatedGit } from "../lib/update-git.mjs";
test("Git initializes without the user configuration on this platform", (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ac-git-"));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const git = isolatedGit(tmp);
  assert.equal(git("rev-parse", "--is-inside-work-tree").trim(), "true");
  assert.equal(git("config", "--global", "--list").trim(), "");
});
