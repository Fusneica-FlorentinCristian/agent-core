import { spawn, execFileSync } from "node:child_process";
import { createInterface } from "node:readline";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import assert from "node:assert/strict";
const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "agent-core-probe-"));
let home = path.join(cwd, ".codex");
fs.mkdirSync(home);
const globalSkill = path.join(
  os.homedir(),
  ".agents/skills/ac-engineer/SKILL.md",
);
const installed = fs.existsSync(globalSkill);
if (installed) execFileSync(process.execPath, ["scripts/doctor.mjs"]);
else
  execFileSync(process.execPath, [
    "scripts/install.mjs",
    "--sandbox",
    cwd,
    "--harness",
    "codex",
  ]);
let cli = process.argv[2] ?? "codex";
let p = spawn(cli, ["app-server"], {
  cwd,
  env: { ...process.env, CODEX_HOME: home },
  stdio: ["pipe", "pipe", "ignore"],
});
let timer = setTimeout(() => p.kill(), 20000);
const send = (data) => p.stdin.write(JSON.stringify(data) + "\n");
send({
  id: 1,
  method: "initialize",
  params: { clientInfo: { name: "core_probe", version: "1.0.0" } },
});
let found = false;
try {
  for await (let line of createInterface({ input: p.stdout })) {
    let m = JSON.parse(line);
    if (m.error) throw Error(m.error.message);
    if (m.id === 1) {
      send({ method: "initialized" });
      send({
        id: 2,
        method: "skills/list",
        params: { cwds: [cwd], forceReload: true },
      });
    }
    if (m.id === 2) {
      let list = m.result.data
        .flatMap((x) => x.skills)
        .filter((s) => s.name.startsWith("ac-"));
      console.log(
        list.map((s) => ({ name: s.name, scope: s.scope, enabled: s.enabled })),
      );
      assert.deepEqual(
        list.map((s) => s.name),
        ["ac-engineer"],
      );
      assert.equal(list[0].enabled, true);
      assert.equal(list[0].scope, installed ? "user" : "repo");
      assert.equal(
        fs.realpathSync(list[0].path),
        fs.realpathSync(
          installed
            ? globalSkill
            : path.join(cwd, ".agents/skills/ac-engineer/SKILL.md"),
        ),
      );
      found = true;
      break;
    }
  }
  assert(found, "No native discovery response");
} finally {
  clearTimeout(timer);
  p.kill();
  if (p.exitCode === null && p.signalCode === null)
    await new Promise((r) => p.once("exit", r));
  await fs.promises.rm(cwd, {
    recursive: true,
    force: true,
    maxRetries: 6,
    retryDelay: 300,
  });
}
