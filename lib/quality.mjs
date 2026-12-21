import { json, read, skills } from "./core.mjs";
import { getEncoding } from "js-tiktoken";
import fs from "node:fs";
import assert from "node:assert/strict";
const b = json("budgets.config.json"),
  o = json("overlap.config.json");
let codecs;
export function tokens(s) {
  codecs ??= ["o200k_base", "cl100k_base"].map((n) => getEncoding(n));
  return Math.max(...codecs.map((c) => c.encode(s, "all", []).length));
}
export function budget(s, kind, name) {
  let [lines, cap] = b[kind];
  assert(s.replace(/\n$/, "").split("\n").length <= lines, kind + " line cap");
  let n = tokens(s);
  assert(n <= Math.min(cap, b.limits[name] ?? cap), kind + " token cap " + n);
  return n;
}
export function measure() {
  let list = skills(),
    total = 0,
    metadata = 0;
  assert(list.length <= b.maxSkills);
  for (let s of list) {
    let id = s.name.slice(3);
    assert(Object.hasOwn(b.limits, id));
    total += budget(s.text, "skill", id);
    assert(tokens(s.description) <= b.description);
    metadata += tokens(s.name + " " + s.description);
    let path = "skills/" + s.name + "/references";
    if (fs.existsSync(path)) {
      let refs = fs.readdirSync(path);
      assert(refs.length <= b.maxRefs);
      for (let f of refs) {
        assert(s.body.includes("references/" + f));
        budget(read(path + "/" + f), "reference");
      }
    }
  }
  assert(total <= b.total && metadata <= b.metadata);
  return {
    router: budget(read("AGENTS.md"), "router"),
    metadata,
    total,
    count: list.length,
  };
}
const words = (s) => s.toLowerCase().match(/[a-z0-9]+/g) ?? [];
export function similarity(a, b) {
  let x = words(a),
    y = words(b);
  let freq = (t) => {
    let m = new Map();
    for (let w of t) m.set(w, (m.get(w) ?? 0) + 1);
    return m;
  };
  let u = freq(x),
    v = freq(y);
  let dot = (a, b) => [...a].reduce((n, [k, w]) => n + w * (b.get(k) ?? 0), 0);
  let cos = dot(u, v) / Math.sqrt(dot(u, u) * dot(v, v) || 1);
  let gram = (t) => new Set(t.slice(1).map((w, i) => t[i] + " " + w));
  let l = gram(x),
    r = gram(y);
  return 0.55 * cos + (0.45 * l.intersection(r).size) / (l.union(r).size || 1);
}
export function overlap(list = skills()) {
  for (let [i, a] of list.entries())
    for (let b of list.slice(i + 1)) {
      let n = Math.max(
        similarity(a.body, b.body),
        similarity(a.description, b.description),
      );
      if (n >= o.warn)
        console.warn(a.name ?? "fixture", b.name ?? "fixture", n);
      assert(
        n < o.review,
        n >= o.block ? "duplicate" : "curation review required",
      );
    }
}
