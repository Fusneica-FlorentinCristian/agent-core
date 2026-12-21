import { compile } from "../lib/adapters.mjs";
import { hash } from "../lib/core.mjs";
console.log(
  hash(
    JSON.stringify(
      Object.fromEntries(
        Object.entries(compile()).filter(([k]) =>
          k.startsWith("codex/skills/"),
        ),
      ),
    ),
  ),
);
