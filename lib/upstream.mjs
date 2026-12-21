import { hash } from "./core.mjs";
import assert from "node:assert/strict";
async function get(url, auth = false) {
  const headers =
    auth && process.env.GH_TOKEN
      ? { Authorization: "Bearer " + process.env.GH_TOKEN }
      : {};
  let r = await fetch(url, {
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(20000),
  });
  assert(r.ok, "HTTP " + r.status + " " + url);
  let bytes = 0,
    parts = [];
  for await (const chunk of r.body) {
    bytes += chunk.length;
    assert(bytes <= 1048576, "Oversized resource");
    parts.push(chunk);
  }
  return Buffer.concat(parts).toString("utf8").replaceAll("\r\n", "\n");
}
export async function inspect(s, pinned = false, fetchText = get) {
  let commit = pinned
    ? s.revision
    : JSON.parse(
        await fetchText(
          "https://api.github.com/repos/" + s.repository + "/commits/" + s.ref,
          true,
        ),
      ).sha;
  assert.match(commit, /^[0-9a-f]{40}$/);
  if (!pinned && commit === s.revision) return [];
  let root =
    "https://raw.githubusercontent.com/" + s.repository + "/" + commit + "/";
  let changes = [];
  let files = [
    { path: s.license.path, sha256: s.pin.licenseHash },
    ...s.pin.files,
  ];
  for (let i = 0; i < files.length; i += 5)
    await Promise.all(
      files.slice(i, i + 5).map(async (f) => {
        let candidate = hash(await fetchText(root + f.path));
        if (candidate === f.sha256) return;
        assert(!pinned, "Pin mismatch " + f.path);
        assert(
          f.path !== s.license.path && !f.path.includes("LICENSE"),
          "Review license change in " + s.id,
        );
        let rule = s.imports.find((x) => x.path === f.path);
        changes.push({
          source: s.id,
          base: s.revision,
          commit,
          path: f.path,
          previous: f.sha256,
          candidate,
          strategy: rule.strategy,
          destination: rule.destination,
          disposition: "pending",
        });
      }),
    );
  return changes.sort((a, b) => a.path.localeCompare(b.path));
}
