import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import assert from "node:assert/strict";
import { arg, has, json, hash, validate } from "./core.mjs";
import { compile, hosts, materialize, check } from "./adapters.mjs";
const stat = (p) => fs.lstatSync(p, { throwIfNoEntry: false });
function guard(base, p) {
  let rel = path.relative(base, p);
  assert(!rel.startsWith("..") && !path.isAbsolute(rel));
  let cursor = base;
  for (let step of ["", ...rel.split(path.sep)]) {
    cursor = path.join(cursor, step);
    let info = stat(cursor);
    if (info)
      assert(
        info.isDirectory() && !info.isSymbolicLink(),
        "Unsafe parent " + cursor,
      );
  }
}
function link(p, t) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.symlinkSync(t, p, process.platform === "win32" ? "junction" : "dir");
}
function matches(p, t) {
  return stat(p)?.isSymbolicLink() && path.resolve(fs.readlinkSync(p)) === t;
}
export function run(action) {
  const seen = new Set();
  for (let i = 2; i < process.argv.length; i++) {
    let flag = process.argv[i];
    assert(!seen.has(flag), "Duplicate flag " + flag);
    seen.add(flag);
    if (["--project", "--sandbox", "--profile", "--harness"].includes(flag)) {
      arg(flag.slice(2));
      i++;
    } else
      assert(
        ["--all", "--dry-run", "--repair"].includes(flag),
        "Unknown flag " + flag,
      );
  }
  assert(!(has("all") && has("harness")));
  if (action === "install")
    assert(
      ["all", "project", "sandbox", "harness", "repair"].some(has),
      "Specify installation scope",
    );
  let root = path.resolve(arg("sandbox", arg("project", os.homedir())));
  assert(!(has("sandbox") && has("project")));
  assert(root !== path.parse(root).root);
  if (has("project")) assert(stat(root)?.isDirectory());
  if (has("sandbox")) assert(root !== os.homedir() && root !== process.cwd());
  let project = has("project"),
    state = path.join(root, project ? ".agent-core" : ".config/agent-core");
  guard(root, state);
  let manifest = path.join(state, "installation.json");
  assert(!stat(manifest)?.isSymbolicLink());
  let old = stat(manifest) ? validate("installation", json(manifest)) : null;
  let profile = arg("profile", old?.profile ?? "minimal");
  let choice = arg("harness", has("all") ? "all" : (old?.choice ?? "all"));
  let names = choice === "all" ? Object.keys(hosts) : choice.split(",");
  assert(names.length && names.every((h) => Object.hasOwn(hosts, h)));
  let full = compile(profile);
  let ids = JSON.parse(full["index.json"]);
  let dirs = new Map();
  for (let h of names) {
    let shared = names.includes("codex") && h !== "claude";
    let dir = shared
      ? ".agents"
      : project && h === "opencode"
        ? ".opencode"
        : project && h === "antigravity"
          ? ".agents"
          : hosts[h][0];
    dirs.set(
      dir,
      shared || (names.includes("codex") && profile !== "explicit")
        ? "codex"
        : h,
    );
  }
  const selected = new Set(dirs.values());
  const out = Object.fromEntries(
    Object.entries(full).filter(
      ([k]) => selected.has(k.split("/")[0]) && k.includes("/skills/"),
    ),
  );
  // Grok shares the Codex discovery root in a combined explicit install.
  if (
    profile === "explicit" &&
    names.includes("grok") &&
    names.includes("codex")
  ) {
    for (let key of Object.keys(out))
      if (key.startsWith("codex/") && key.endsWith("/SKILL.md"))
        out[key] = full[key.replace("codex/", "grok/")];
  }
  let digest = hash(JSON.stringify(out));
  let build = path.join(state, "builds", digest);
  guard(root, build);
  if (project && action === "install") {
    let ancestors = new Set([os.homedir()]);
    for (let p = path.dirname(root); p !== path.dirname(p); p = path.dirname(p))
      ancestors.add(p);
    for (let parent of ancestors)
      for (let [dir] of dirs)
        for (let id of ids) {
          const candidate = path.join(parent, dir, "skills", id);
          assert(!stat(candidate), "Existing inherited skill " + candidate);
        }
  }
  const entries = [];
  for (let [dir, h] of dirs)
    for (let id of ids) {
      let p = path.join(root, dir, "skills", id);
      guard(root, path.dirname(p));
      entries.push({ p, h, id });
    }
  if (old) {
    assert.equal(old.root, root);
    assert.equal(old.profile, profile, "Uninstall old profile first");
    assert.equal(old.choice, choice);
    assert.match(old.digest, /^[0-9a-f]{64}$/);
    assert.deepEqual(old.entries, entries);
    if (action !== "uninstall")
      assert.equal(
        old.digest,
        digest,
        "Build changed. Uninstall owned links before upgrading.",
      );
  } else assert.equal(action, "install", "No installation manifest");
  if (action === "uninstall") build = path.join(state, "builds", old.digest);
  const target = (e) => path.join(build, e.h, "skills", e.id);
  let missing = [];
  for (let e of entries) {
    if (stat(e.p))
      assert(old && matches(e.p, target(e)), "Collision or drift at " + e.p);
    else missing.push(e);
  }
  if (action === "install") {
    let roots = new Set([
      ...Object.values(hosts).map((x) => x[0]),
      ".codex",
      ".opencode",
    ]);
    for (let dir of roots)
      for (let id of ids) {
        let p = path.join(root, dir, "skills", id);
        if (stat(p))
          assert(
            entries.some((e) => e.p === p),
            "Other discovery entry " + p,
          );
      }
  }
  if (action === "doctor" || (old && action === "install" && !has("repair")))
    assert(!missing.length, "Missing managed links. Use --repair");
  if (action !== "uninstall" && stat(build)) check(build, out);
  if (action === "doctor") {
    check(build, out);
    for (let e of entries)
      assert.equal(fs.realpathSync(e.p), fs.realpathSync(target(e)));
  }
  if (!has("dry-run") && action !== "doctor") {
    fs.mkdirSync(state, { recursive: true });
    const lock = path.join(state, "install.lock");
    let fd = fs.openSync(lock, "wx"),
      changed = [];
    try {
      assert.deepEqual(
        stat(manifest) ? validate("installation", json(manifest)) : null,
        old,
      );
      if (action === "uninstall") {
        for (let e of entries)
          if (stat(e.p)) {
            assert(matches(e.p, target(e)));
            fs.unlinkSync(e.p);
            changed.push(e);
          }
        fs.unlinkSync(manifest);
      } else {
        if (!stat(build)) {
          fs.mkdirSync(path.dirname(build), { recursive: true });
          let stage = fs.mkdtempSync(path.join(state, "stage-"));
          materialize(stage + "/out", out);
          check(stage + "/out", out);
          fs.renameSync(stage + "/out", build);
          fs.rmdirSync(stage);
        }
        check(build, out);
        for (let e of missing) {
          link(e.p, target(e));
          changed.push(e);
          assert(matches(e.p, target(e)));
          assert.equal(fs.realpathSync(e.p), fs.realpathSync(target(e)));
        }
        if (!old) {
          let tmp = manifest + "." + process.pid;
          fs.writeFileSync(
            tmp,
            JSON.stringify({ root, profile, choice, digest, entries }, null, 2),
            { flag: "wx" },
          );
          fs.renameSync(tmp, manifest);
        }
      }
    } catch (error) {
      for (let e of changed.reverse()) {
        if (action === "uninstall" && !stat(e.p)) link(e.p, target(e));
        else if (action === "install" && matches(e.p, target(e)))
          fs.unlinkSync(e.p);
      }
      throw error;
    } finally {
      fs.closeSync(fd);
      fs.unlinkSync(lock);
    }
  }
  console.log(
    JSON.stringify({
      action,
      profile,
      dryRun: has("dry-run"),
      digest,
      paths: entries.map((e) => e.p),
      changes:
        action === "install"
          ? missing.length
          : action === "uninstall"
            ? entries.length - missing.length
            : 0,
    }),
  );
}
