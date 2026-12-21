import { skills, write } from "../lib/core.mjs";
write(
  "registry/skills.json",
  skills().map(({ name, description }) => ({ name, description })),
);
