import assert from "node:assert/strict";
import { probe, routing, strict } from "../lib/behavior.mjs";

const [host, kind, root] = process.argv.slice(2);
assert(["codex", "cursor", "antigravity"].includes(host));
assert(["0", "1", "2", "3", "strict", "auto", "direct"].includes(kind));
assert(root);
const prefix = host === "codex" ? "$ac-engineer " : "/ac-engineer ";
console.log(
  kind === "strict"
    ? prefix + strict(root, host)
    : ["auto", "direct"].includes(kind)
      ? probe(kind, root, host)
      : routing(Number(kind), host),
);
