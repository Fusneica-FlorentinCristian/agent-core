// Run from a pinned, trusted installation. Never import code from the candidate.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { isolatedGit } from "../lib/update-git.mjs";
import { repo, verifyHead } from "../lib/public-update.mjs";
import { promote } from "../lib/promote.mjs";
const api = async (suffix) => {
  const r = await fetch("https://api.github.com/repos/" + repo + "/" + suffix, {
    redirect: "error",
    signal: AbortSignal.timeout(25000),
    headers: { "User-Agent": "agent-core-local" },
  });
  assert(r.ok, "GitHub " + r.status);
  return r.json();
};
const home = os.homedir(),
  state = path.join(home, ".config/agent-core");
const receipt = path.join(state, "public.json");
assert.equal(process.argv.length, 2);
assert(fs.lstatSync(state).isDirectory());
const last = fs.existsSync(receipt)
  ? JSON.parse(fs.readFileSync(receipt))
  : null;
const sha = await verifyHead(api, last?.sha);
if (last?.sha === sha) {
  promote(home, sha, null, last);
  console.log("Current", sha);
} else {
  const cwd = process.cwd(),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agent-core-update-"));
  try {
    const git = isolatedGit(tmp);
    git(
      "fetch",
      "--quiet",
      "--depth=1",
      "--no-tags",
      "https://github.com/" + repo + ".git",
      sha,
    );
    assert.equal(git("rev-parse", "FETCH_HEAD").trim(), sha);
    const files = git("ls-tree", "-r", sha).trim().split("\n");
    for (const entry of files) {
      const [meta, file] = entry.split("\t");
      if (
        !/^(?:skills\/ac-[a-z-]+\/(?:SKILL\.md|references\/[a-z-]+\.md)|(?:adapters|models|routing)\.config\.json|package\.json|registry\/minimal\.sha256)$/.test(
          file,
        )
      )
        continue;
      assert(meta.startsWith("100644 blob "));
      const dest = path.join(tmp, file);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, git("cat-file", "blob", meta.split(" ")[2]), {
        flag: "wx",
      });
    }
    // Schemas and compiler are trusted local code. Only Markdown and JSON are inputs.
    fs.cpSync(
      new URL("../schemas/", import.meta.url),
      path.join(tmp, "schemas"),
      { recursive: true },
    );
    process.chdir(tmp);
    const { compile } = await import("../lib/adapters.mjs");
    const out = Object.fromEntries(
      Object.entries(compile()).filter(([k]) => k.startsWith("codex/skills/")),
    );
    const { hash } = await import("../lib/core.mjs");
    assert.equal(
      hash(JSON.stringify(out)),
      fs.readFileSync("registry/minimal.sha256", "utf8").trim(),
      "Compiler mismatch",
    );
    assert.equal(
      (await api("commits/main")).sha,
      sha,
      "Main advanced during validation",
    );
    promote(home, sha, out, last);
    console.log("Verified", sha);
  } finally {
    process.chdir(cwd);
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
