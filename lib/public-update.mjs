import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

export const repo = "Fusneica-FlorentinCristian/agent-core";
const required = [
  "verify",
  "source-integrity",
  "platform (windows-latest)",
  "platform (macos-latest)",
];
export async function verifyHead(api, previous) {
  const main = await api("commits/main");
  const sha = main.sha;
  assert.match(sha, /^[a-f0-9]{40}$/);
  assert(main.commit.verification.verified);
  if (previous === sha) return sha;
  if (previous) {
    assert.match(previous, /^[a-f0-9]{40}$/);
    assert.equal(
      (await api("compare/" + previous + "..." + sha + "?per_page=1")).status,
      "ahead",
    );
  }
  const pr = (await api("commits/" + sha + "/pulls")).find(
    (p) =>
      p.merged_at &&
      p.base.ref === "main" &&
      p.base.repo.id === 1505114075 &&
      p.merge_commit_sha === sha,
  );
  assert(pr, "Missing merged public PR");
  const head = pr.head.sha;
  assert.match(head, /^[a-f0-9]{40}$/);
  assert.equal(
    (await api("commits/" + head)).commit.tree.sha,
    main.commit.tree.sha,
    "Tree differs from verified PR",
  );
  const { check_runs } = await api(
    "commits/" + head + "/check-runs?per_page=100",
  );
  for (const name of required) {
    const runs = check_runs.filter(
      (r) => r.name === name && r.app.id === 15368 && r.head_sha === head,
    );
    assert(
      runs.length &&
        runs.every(
          (r) => r.status === "completed" && r.conclusion === "success",
        ),
      name,
    );
  }
  return sha;
}

export function fingerprint(root) {
  const h = createHash("sha256");
  function walk(dir) {
    assert(fs.lstatSync(dir).isDirectory());
    for (const name of fs.readdirSync(dir).sort()) {
      const p = path.join(dir, name),
        st = fs.lstatSync(p);
      if (st.isDirectory()) walk(p);
      else {
        assert(st.isFile(), "Foreign build entry");
        h.update(
          JSON.stringify([
            path.relative(root, p).replaceAll("\\", "/"),
            st.size,
          ]),
        );
        h.update(fs.readFileSync(p));
      }
    }
  }
  walk(root);
  return h.digest("hex");
}
