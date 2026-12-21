import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { hash } from "./core.mjs";
import { fingerprint, repo } from "./public-update.mjs";

const stat = (p) => fs.lstatSync(p, { throwIfNoEntry: false });
function writeAtomic(file, value) {
  const temp = file + "." + process.pid;
  fs.writeFileSync(temp, JSON.stringify(value, null, 2), { flag: "wx" });
  fs.renameSync(temp, file);
}
export function promote(home, sha, out, last) {
  const state = path.join(home, ".config/agent-core"),
    builds = path.join(state, "builds");
  for (const dir of [home, path.join(home, ".config"), state, builds])
    assert(stat(dir)?.isDirectory());
  const lock = path.join(state, "install.lock"),
    fd = fs.openSync(lock, "wx");
  try {
    const file = path.join(state, "installation.json"),
      receipt = path.join(state, "public.json");
    assert(stat(file)?.isFile());
    if (stat(receipt)) assert(stat(receipt).isFile());
    assert.deepEqual(
      stat(receipt) ? JSON.parse(fs.readFileSync(receipt)) : null,
      last,
    );
    const old = JSON.parse(fs.readFileSync(file));
    const entries = [".agents", ".claude"].map((d) => ({
      p: path.join(home, d, "skills/ac-engineer"),
      h: "codex",
      id: "ac-engineer",
    }));
    assert.deepEqual(old, {
      root: home,
      profile: "minimal",
      choice: "all",
      entries,
      digest: old.digest,
    });
    assert.match(old.digest, /^[0-9a-f]{64}$/);
    const current = path.join(builds, old.digest);
    const target = (b) => path.join(b, "codex/skills/ac-engineer");
    const owns = (p, b) =>
      stat(p)?.isSymbolicLink() &&
      path.resolve(fs.readlinkSync(p)) === target(b);
    for (const { p } of entries) {
      assert(
        stat(path.dirname(p)).isDirectory() &&
          stat(path.dirname(path.dirname(p))).isDirectory(),
      );
      assert(owns(p, current), "Unowned discovery link");
    }
    for (const root of [
      ".agents",
      ".claude",
      ".cursor",
      ".grok",
      ".codex",
      ".opencode",
      ".config/opencode",
      ".gemini/config",
      ".gemini/antigravity",
      ".agent",
    ]) {
      const dir = path.join(home, root, "skills");
      if (stat(dir))
        for (const name of fs.readdirSync(dir)) {
          if (/^ac-/i.test(name))
            assert(
              entries.some((e) => e.p === path.join(dir, name)),
              "Conflicting discovery entry " + name,
            );
        }
    }
    const before = fingerprint(current);
    if (last) {
      assert(
        last.repo === repo &&
          last.digest === old.digest &&
          last.fingerprint === before,
        "Installed content drift",
      );
    }
    if (!out) {
      assert(last?.sha === sha);
      return;
    }
    const digest = hash(JSON.stringify(out)),
      build = path.join(builds, digest);
    assert(
      last || digest === old.digest,
      "Enroll from a matching verified minimal install first",
    );
    for (const key of Object.keys(out))
      assert(
        /^codex\/skills\/ac-engineer\/(?:SKILL\.md|agents\/openai\.yaml|references\/[a-z-]+\.md|assets\/ac-[a-z-]+\/[a-z-]+\.md)$/.test(
          key,
        ),
        key,
      );
    assert(out["codex/skills/ac-engineer/SKILL.md"]);
    const stage = fs.mkdtempSync(path.join(state, "verified-"));
    let expected;
    try {
      for (const [key, value] of Object.entries(out)) {
        const dest = path.join(stage, key);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, value, { flag: "wx" });
      }
      expected = fingerprint(stage);
      if (!stat(build)) fs.renameSync(stage, build);
      assert.equal(fingerprint(build), expected);
    } finally {
      if (stat(stage)) fs.rmSync(stage, { recursive: true, force: true });
    }
    const changed = [];
    const link = (p, b) =>
      fs.symlinkSync(
        target(b),
        p,
        process.platform === "win32" ? "junction" : "dir",
      );
    let wrote = false;
    try {
      if (digest !== old.digest) {
        for (const { p } of entries) {
          assert(owns(p, current));
          fs.unlinkSync(p);
          changed.push(p);
          link(p, build);
          assert(owns(p, build));
        }
        writeAtomic(file, { ...old, digest });
        wrote = true;
      }
      writeAtomic(receipt, {
        repo,
        sha,
        digest,
        fingerprint: expected,
        previous: last?.digest ?? old.digest,
      });
    } catch (error) {
      if (wrote) writeAtomic(file, old);
      for (const p of changed.reverse()) {
        if (owns(p, build)) fs.unlinkSync(p);
        if (!stat(p)) link(p, current);
      }
      throw error;
    }
  } finally {
    fs.closeSync(fd);
    fs.unlinkSync(lock);
  }
}
