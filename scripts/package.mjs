import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { hosts, compile, check } from "../lib/adapters.mjs";
import { hash, write } from "../lib/core.mjs";
check("dist", compile());
let manifest = [];
fs.mkdirSync(".tmp/packages", { recursive: true });
for (let host of Object.keys(hosts)) {
  let file = ".tmp/packages/" + host + ".tar.gz";
  execFileSync("tar", ["-czf", file, "-C", "dist/" + host, "."]);
  let files = execFileSync("tar", ["-tzf", file], { encoding: "utf8" });
  if (!files.includes("skills/ac-engineer/SKILL.md")) throw Error(host);
  manifest.push(hash(fs.readFileSync(file)) + "  " + host + ".tar.gz");
}
write(".tmp/packages/SHA256SUMS", manifest.join("\n") + "\n");
console.log("Six local archives in .tmp/packages");
