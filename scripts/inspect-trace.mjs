import fs from "node:fs";
import { inspect } from "../lib/native-trace.mjs";
const [host, mode, file] = process.argv.slice(2);
const events = fs
  .readFileSync(file, "utf8")
  .trim()
  .split(/\r?\n/)
  .map((line) => JSON.parse(line));
const result = inspect(host, mode, events);
console.log(JSON.stringify(result));
if (result.exact === false) process.exitCode = 1;
