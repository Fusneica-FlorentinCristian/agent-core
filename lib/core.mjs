import fs from "node:fs";
import { createHash } from "node:crypto";
import { dirname } from "node:path";
import Ajv from "ajv";
import YAML from "yaml";
import assert from "node:assert/strict";
export const read = (p) => fs.readFileSync(p, "utf8").replaceAll("\r\n", "\n");
export const json = (p) => JSON.parse(read(p));
export const hash = (s) => createHash("sha256").update(s).digest("hex");
export const write = (p, s) => {
  fs.mkdirSync(dirname(p), { recursive: true });
  fs.writeFileSync(
    p,
    typeof s === "string" ? s : JSON.stringify(s, null, 2) + "\n",
  );
};
export const yaml = (s) => YAML.parse(s, { maxAliasCount: 0 });
const validators = new Map();
export function validate(name, data) {
  if (!validators.has(name))
    validators.set(
      name,
      new Ajv().compile(json("schemas/" + name + ".schema.json")),
    );
  const v = validators.get(name);
  assert(v(data), name + " " + JSON.stringify(v.errors));
  return data;
}
export function parse(name, text) {
  const m = text.match(/^---\n([\s\S]+?)\n---\n([\s\S]+)/);
  assert(m && m[2].trim(), "missing frontmatter or workflow");
  let meta = validate("skill", yaml(m[1]));
  assert.equal(name, meta.name);
  return { ...meta, body: m[2], text };
}
export const skills = () =>
  fs
    .readdirSync("skills")
    .sort()
    .map((n) => parse(n, read("skills/" + n + "/SKILL.md")));
export const has = (k) => process.argv.includes("--" + k);
export function arg(k, fallback) {
  if (!has(k)) return fallback;
  let val = process.argv[process.argv.indexOf("--" + k) + 1];
  assert(val && !val.startsWith("--"), "missing value for " + k);
  return val;
}
