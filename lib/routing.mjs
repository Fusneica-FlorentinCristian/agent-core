import { json, skills } from "./core.mjs";
import assert from "node:assert/strict";
export const { routes } = json("routing.config.json");
export function route(prompt) {
  let mode =
    /plan only|plan mode|design only|without implementation|only (?:plan|design)|planning only/i.test(
      prompt,
    )
      ? "plan"
      : /review only|review this|audit only|only review/i.test(prompt)
        ? "review"
        : /read.only|(?:do not|never|don.t) (?:edit|modify|change|write|create|touch|delete)|no (?:writes|changes|edits)|without (?:writing|editing)|diagnose only|why\b|investigate only|without changing/i.test(
              prompt,
            )
          ? "read"
          : "normal";
  let explicit = prompt.match(/(?:\$|\/)ac-([a-z-]+)\b/)?.[1];
  let id =
    mode === "plan"
      ? "design"
      : mode === "review"
        ? "review"
        : Object.hasOwn(routes, explicit)
          ? explicit
          : (Object.keys(routes).find((k) =>
              new RegExp("\\b(?:" + routes[k] + ")\\b", "i").test(prompt),
            ) ?? "engineer");
  return { skill: "ac-" + id, mode };
}
export function router() {
  let list = skills();
  assert.deepEqual(
    list.map((s) => s.name),
    Object.keys(routes)
      .map((k) => "ac-" + k)
      .sort(),
  );
  let lines = list.map((s) => "- " + s.name + " — " + s.description);
  return (
    "# Engineering routes\n\nPreserve explicit scope and project policy. Select one matching workflow. For minimal installs invoke ac-engineer. For direct source access open skills/<name>/SKILL.md.\n\n" +
    lines.join("\n") +
    "\n\nRoute unknown causes to investigation before repair. Resolve consequential uncertainty before implementation. Check isolation before writes and verify before completion. Stop at a requested plan, diagnosis or review.\n"
  );
}
