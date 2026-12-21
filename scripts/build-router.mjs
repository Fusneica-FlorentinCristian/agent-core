import { router } from "../lib/routing.mjs";
import { write } from "../lib/core.mjs";
write("AGENTS.md", router());
