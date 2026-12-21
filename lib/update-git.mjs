import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
export function isolatedGit(tmp) {
  const config = path.join(tmp, "empty.gitconfig");
  fs.writeFileSync(config, "", { flag: "wx" });
  const git = (...args) =>
    execFileSync(
      "git",
      ["-c", "core.hooksPath=" + path.join(tmp, "disabled"), ...args],
      {
        cwd: tmp,
        encoding: "utf8",
        timeout: 60000,
        windowsHide: true,
        env: {
          ...Object.fromEntries(
            Object.entries(process.env).filter(([k]) =>
              /^(PATH|SystemRoot|WINDIR|TEMP|TMP|HOME|USERPROFILE|PATHEXT|COMSPEC)$/i.test(
                k,
              ),
            ),
          ),
          GIT_TERMINAL_PROMPT: "0",
          GIT_CONFIG_NOSYSTEM: "1",
          GIT_CONFIG_GLOBAL: config,
        },
      },
    );
  git("init", "--quiet");
  return git;
}
