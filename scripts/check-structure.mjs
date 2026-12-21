import { skills, read, parse } from "../lib/core.mjs";
import fs from "node:fs";
parse("ac-example", read("templates/skill.md.txt"));
if (fs.existsSync("skills")) skills();
