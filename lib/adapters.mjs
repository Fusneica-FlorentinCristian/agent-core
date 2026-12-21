import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import YAML from "yaml";
import { validate, json, skills, hash, read, write } from "./core.mjs";
import { router } from "./routing.mjs";
export const hosts = validate("adapters", json("adapters.config.json"));
export function models(config = json("models.config.json")) {
  validate("models", config);
  assert.equal(config.defaultTier, "standard");
  for (let k of [
    "allowFastMode",
    "allowPaidFallback",
    "allowAutomaticProviderSwitch",
    "allowUnapprovedDelegation",
  ])
    assert.equal(config.policy[k], false);
  for (let h of Object.keys(hosts))
    assert.equal(config.harnesses[h].selection, "inherit");
  assert.equal(config.tiers["review-panel"].requiresDelegationAuthority, true);
  assert(
    !/fast/i.test(
      JSON.stringify([config.harnesses, ...Object.values(config.tiers)]),
    ),
  );
}
export function compile(profile = "minimal", target = "all") {
  assert(["minimal", "explicit", "adaptive"].includes(profile));
  models();
  let all = skills(),
    out = {},
    selected =
      profile === "minimal" ? all.filter((s) => s.name === "ac-engineer") : all;
  const put = (key, v) =>
    (out[key] = typeof v === "string" ? v : JSON.stringify(v, null, 2) + "\n");
  for (let h of target === "all" ? Object.keys(hosts) : [target]) {
    assert(Object.hasOwn(hosts, h));
    const manifest = hosts[h][1];
    if (manifest) {
      let schema = {
        grok: "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
        antigravity: "https://antigravity.google/schemas/v1/plugin.json",
      }[h];
      put(h + "/" + manifest, {
        $schema: schema,
        name: "agent-core",
        description: "Portable engineering workflows",
        version: json("package.json").version,
        author: { name: "Agent Core" },
      });
    }
    if (h === "cursor")
      put(
        "cursor/rules/agent-core.mdc",
        "---\ndescription: Route a coding request via ac-engineer\nalwaysApply: false\n---\nUse ac-engineer for workflow selection.\n",
      );
    for (let s of selected) {
      let prefix = h + "/skills/" + s.name + "/";
      let text = s.text;
      if (["claude", "grok"].includes(h) && profile === "explicit")
        text = text.replace("---\n", "---\ndisable-model-invocation: true\n");
      put(prefix + "SKILL.md", text);
      if (h === "codex")
        put(
          prefix + "agents/openai.yaml",
          YAML.stringify({
            interface: {
              display_name: s.name,
              short_description: s.description,
              default_prompt: "Use $" + s.name + " for this task.",
            },
            policy: { allow_implicit_invocation: profile !== "explicit" },
          }),
        );
      let routes = [
        "# Select one workflow",
        "Honor explicit scope. Read one linked workflow only when needed.",
      ];
      for (let w of s.name === "ac-engineer" ? all : [s]) {
        let dir = "skills/" + w.name + "/references";
        let nested = w !== s;
        let bundled = profile === "minimal" && nested;
        if (nested) {
          let file = bundled ? w.name + ".md" : "../../" + w.name + "/SKILL.md";
          routes.push("- [" + w.name + "](" + file + ") " + w.description);
          if (!bundled) continue;
          put(
            prefix + "references/" + file,
            w.body.replaceAll(
              "references/",
              "the skill-root path assets/" + w.name + "/",
            ),
          );
        }
        if (fs.existsSync(dir))
          for (let f of fs.readdirSync(dir)) {
            assert(/^[a-z-]+\.md$/.test(f));
            put(
              prefix + (nested ? "assets/" + w.name + "/" : "references/") + f,
              read(dir + "/" + f),
            );
          }
      }
      if (s.name === "ac-engineer")
        put(prefix + "references/routes.md", routes.join("\n") + "\n");
    }
  }
  put(
    "index.json",
    selected.map((s) => s.name),
  );
  put("build-manifest.json", {
    profile,
    target,
    source: hash(router()),
    files: Object.fromEntries(
      Object.entries(out).map(([k, v]) => [k, hash(v)]),
    ),
  });
  put(
    "checksums.sha256",
    Object.keys(out)
      .sort()
      .map((k) => hash(out[k]) + "  " + k)
      .join("\n") + "\n",
  );
  return out;
}
export function materialize(folder, out) {
  assert(!fs.existsSync(folder));
  for (let [p, v] of Object.entries(out)) write(path.join(folder, p), v);
}
export function check(folder, out) {
  const paths = fs.readdirSync(folder, { recursive: true });
  for (let file of paths)
    assert(
      !fs.lstatSync(path.join(folder, file)).isSymbolicLink(),
      "Unexpected symlink in build",
    );
  assert.deepEqual(
    paths
      .filter((p) => fs.lstatSync(path.join(folder, p)).isFile())
      .map((p) => p.replaceAll("\\", "/"))
      .sort(),
    Object.keys(out).sort(),
  );
  for (let [p, v] of Object.entries(out))
    assert.equal(hash(fs.readFileSync(path.join(folder, p))), hash(v), p);
}
