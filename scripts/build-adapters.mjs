import fs from "node:fs";
import { arg, has, json, hash } from "../lib/core.mjs";
import { compile, check, materialize } from "../lib/adapters.mjs";
let target = arg("harness", "all"),
  profile = arg("profile", "minimal");
let out = compile(profile, target),
  folder = "dist";
if (!has("check")) {
  let temp = fs.mkdtempSync(".build-");
  materialize(temp + "/out", out);
  check(temp + "/out", out);
  if (fs.existsSync(folder)) {
    if (
      fs.lstatSync(folder).isSymbolicLink() ||
      !fs.existsSync(folder + "/build-manifest.json")
    )
      throw Error("Unmanaged dist");
    const previous = json(folder + "/build-manifest.json");
    let known = {
      ...previous.files,
      "build-manifest.json": hash(
        fs.readFileSync(folder + "/build-manifest.json"),
      ),
    };
    const expected =
      Object.keys(known)
        .sort()
        .map((k) => known[k] + "  " + k)
        .join("\n") + "\n";
    known["checksums.sha256"] = hash(expected);
    const actual = fs.readdirSync(folder, { recursive: true });
    for (let rel of actual) {
      const entry = fs.lstatSync(folder + "/" + rel);
      if (entry.isDirectory()) continue;
      if (
        !entry.isFile() ||
        known[rel.replaceAll("\\", "/")] !==
          hash(fs.readFileSync(folder + "/" + rel))
      )
        throw Error("Preserve unrecognized dist entry " + rel);
    }
    fs.renameSync(folder, temp + "/old");
  }
  try {
    fs.renameSync(temp + "/out", folder);
  } catch (e) {
    if (fs.existsSync(temp + "/old")) fs.renameSync(temp + "/old", folder);
    throw e;
  }
  fs.rmSync(temp, { recursive: true });
}
check(folder, out);
console.log(
  JSON.stringify({ profile, target, files: Object.keys(out).length }),
);

if (has("package")) await import("./package.mjs");
