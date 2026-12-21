import { has, arg, json, read, skills } from "../lib/core.mjs";
import { compile, hosts } from "../lib/adapters.mjs";
import { budget } from "../lib/quality.mjs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { posix } from "node:path";
let h = arg("harness", "all");
if (has("transport")) {
  assert(!has("live"));
  assert(["claude", "grok", "opencode", "all"].includes(h));
  for (const host of h === "all" ? ["claude", "grok", "opencode"] : [h])
    for (const mode of ["off", "plain", "activate"])
      execFileSync(
        process.execPath,
        ["scripts/native-transport.mjs", host, mode],
        { stdio: "inherit" },
      );
} else if (has("live")) {
  if (h === "codex")
    execFileSync(
      process.execPath,
      [
        "scripts/probe-codex.mjs",
        ...(process.env.CODEX_BIN ? [process.env.CODEX_BIN] : []),
      ],
      { stdio: "inherit" },
    );
  else if (h === "claude" || h === "antigravity")
    execFileSync(
      h === "claude" ? "claude" : "agy",
      ["plugin", "validate", "./dist/" + h],
      { stdio: "inherit" },
    );
  else
    throw Error(
      "Manual native qualification required. See docs/compatibility.md",
    );
  console.log(
    "Native discovery or manifest probe only. See docs/behavior.md for separate live measurements.",
  );
} else {
  for (let profile of ["minimal", "explicit", "adaptive"]) {
    let out = compile(profile, h);
    for (let host of h === "all" ? Object.keys(hosts) : [h]) {
      let base = host + "/skills/ac-engineer/references/";
      let routes = out[base + "routes.md"];
      budget(routes, "reference");
      let refs = [...routes.matchAll(/\[(ac-[a-z-]+)\]\(([^)]+)\)/g)];
      assert.equal(refs.length, 11);
      for (let [, name, file] of refs) {
        let key = posix.normalize(base + file),
          body = out[key];
        assert(body?.includes("# " + name.slice(3).replaceAll("-", " ")), key);
        for (let [link] of body.matchAll(
          /(?:assets|references)\/[a-z\/-]+\.md/g,
        ))
          assert(
            out[
              posix.join(
                link.startsWith("assets/")
                  ? posix.dirname(posix.dirname(key))
                  : posix.dirname(key),
                link,
              )
            ],
            key + " " + link,
          );
      }
    }
  }
  console.log("All generated routes resolve including secondary references");
}
