import { read, json, hash, validate, yaml } from "./core.mjs";
import assert from "node:assert/strict";
export function sources(
  input = yaml(read("sources.yaml")),
  lock = json("sources.lock.json"),
) {
  let rows = validate("sources", input).sources;
  let pins = validate("sources-lock", lock).sources;
  assert.equal(rows.length, pins.length);
  assert.equal(new Set(rows.map((s) => s.id)).size, rows.length);
  for (const [i, s] of rows.entries()) {
    let pin = pins[i];
    assert.equal(s.id, s.repository.split("/")[0]);
    assert.equal(s.id, pin.id);
    assert.equal(s.repository, pin.repository);
    assert.equal(s.license.path, pin.licensePath);
    assert.equal(s.license.spdx, pin.spdx);
    assert.equal(s.revision, pin.commit);
    assert.deepEqual(
      s.imports.map((f) => f.path),
      pin.files.map((f) => f.path),
    );
    let names = [s.license.path, ...s.imports.map((f) => f.path)];
    assert.equal(names.length, new Set(names).size);
    for (let p of names)
      assert(
        /^[\w.-]+(\/[\w.-]+)*$/.test(p) &&
          !p.split("/").some((n) => /^\.{1,2}$/.test(n)) &&
          /(\.md|\.json|LICENSE(-CONTENT)?(\.txt)?)$/.test(p),
        p,
      );
    for (let f of s.imports)
      assert(/^(PLAN\.md|skills\/ac-[a-z-]+\/SKILL\.md)$/.test(f.destination));
    let license = read("docs/licenses/" + s.id + ".txt");
    assert(
      license.includes(s.license.spdx === "MIT" ? "MIT" : "Apache License"),
    );
    if (s.license.path !== "README.md")
      assert.equal(hash(license), pin.licenseHash);
  }
  return rows.map((s, i) => ({ ...s, pin: pins[i] }));
}
