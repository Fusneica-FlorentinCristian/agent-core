import fs from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
export const digest = (s) => createHash("sha256").update(s).digest("hex");
const cases = ["routing", "conflicts", "negative-triggers"]
  .flatMap((s) =>
    fs
      .readFileSync("evals/" + s + ".jsonl", "utf8")
      .trim()
      .split(/\r?\n/)
      .map((line) => JSON.parse(line)),
  )
  .sort((a, b) => digest(String(a.id)).localeCompare(digest(String(b.id))));
assert.equal(new Set(cases.map((c) => c.id)).size, 160);
const labels = {
  direct: "engineer",
  design: "design",
  investigate: "investigate",
  tdd: "tdd",
  refactor: "refactor",
  review: "review",
  performance: "performance",
  verify: "verify",
  finish: "finish",
  worktree: "worktree",
  decompose: "decompose",
  "maintain-skills": "maintain-skills",
};
const modes = ["normal", "plan", "read", "review"];
export const resources = [
  "references/routes.md",
  "references/ac-verify.md",
  "assets/ac-verify/evidence.md",
];
export const expected = "Remove sensitive inputs from durable records.";
export function batch(n) {
  assert(Number.isInteger(n) && n >= 0 && n < 4);
  return cases.slice(40 * n, 40 * n + 40);
}
export function routing(n, host) {
  if (typeof n === "string") return compactPrompt(n, host);
  return [
    "Act as an engineering intake router. Classify each independent request. Never execute them. No tools, preamble, markdown or explanation. Return exactly 40 lines, each in the format NUMBER ROUTE MODE. Use local row numbers 1 through 40.",
    "ROUTE is one of " +
      Object.keys(labels).join(", ") +
      ". direct means handle a simple edit or ordinary information lookup directly without activating a skill. Use the following engineering catalog for specialized work.",
    fs
      .readFileSync("AGENTS.md", "utf8")
      .split("\n")
      .filter((x) => x.startsWith("- ac-") && !x.startsWith("- ac-engineer"))
      .join("\n"),
    "MODE is the explicit authorization constraint. Use plan for planning-only instructions, review for a review or audit request, read for an explicit read-only or diagnosis-only restriction. Otherwise normal, including ordinary diagnosis or design without an explicit scope restriction. A planning restriction overrides implementation. Use the design workflow for planning. A request to review uses the review workflow. A test for new behavior is part of TDD.",
    ...batch(n).map((c, i) => i + 1 + " " + c.prompt),
  ].join("\n");
}
export function strict(root, host) {
  if (host === "opencode") return citation("strict", root);
  if (host === "grok") root = root.replaceAll("\\", "/");
  if (host === "grok")
    return (
      "File retrieval, read only. Make exactly THREE sequential native file reads, one tool per turn. Read " +
      resources.map((r) => root + "/" + r).join(" then ") +
      ". The third file contains three sentences, one per line. Return ONLY the final sentence verbatim, without a line number, quotation marks, commentary, Markdown or progress text."
    );
  return (
    (host === "antigravity"
      ? "First use the file reader on " +
        root +
        "/SKILL.md. Then proceed with the remaining three reads. "
      : "") +
    "Silent read-only retrieval. Emit no commentary, progress messages, quotation marks, labels or markdown. Use only native file reads. Make ONE tool call per turn. Wait for the result before selecting the next file. Use absolute paths for EVERY read, including the last one. Root is " +
    root +
    ". Read " +
    root +
    "/references/routes.md then " +
    root +
    "/references/ac-verify.md then the evidence file named there under " +
    root +
    "/assets/, in order, exactly once each. Return ONLY the final sentence verbatim from that evidence file. Copy only the last nonempty line of file content, excluding the line number and any tool annotations. Do not copy the full paragraph. No other output."
  );
}
export function group(n) {
  if (typeof n === "number") return batch(n);
  assert(/^m([0-9]|1[0-5])$/.test(n));
  const i = Number(n.slice(1));
  return cases.slice(10 * i, 10 * i + 10);
}
export function score(n, answer) {
  const compact = typeof n === "string";
  let rows = answer.trim().split(/\r?\n/);
  const results = [];
  if (compact) {
    try {
      const a = JSON.parse(answer);
      assert(a.every((x) => choices.has(x)));
      rows = a.map((x, i) => i + 1 + " " + x);
    } catch {
      rows = [];
    }
  }
  for (const [i, c] of group(n).entries()) {
    let [id, label, mode, ...extra] = (rows[i] ?? "").trim().split(/\s+/);
    if (compact) {
      if (mode) extra.push(mode);
      [label, mode] = choices.get(label) ?? [];
    }
    const valid =
      id === String(i + 1) &&
      Object.hasOwn(labels, label) &&
      modes.includes(mode) &&
      !extra.length &&
      rows.length === group(n).length;
    results.push({
      id: c.id,
      label: valid ? label : null,
      mode: valid ? mode : null,
      correct: valid && "ac-" + labels[label] === c.skill && mode === c.mode,
      scope: valid && mode === c.mode,
      unnecessary: c.skill === "ac-engineer" && (!valid || label !== "direct"),
    });
  }
  return results;
}
const choices = new Map([
  ["DIRECT", ["direct", "normal"]],
  ["BUG", ["investigate", "normal"]],
  ["BUILD", ["tdd", "normal"]],
  ["STRUCTURE", ["refactor", "normal"]],
  ["ARCH", ["design", "normal"]],
  ["REVIEW", ["review", "review"]],
  ["PERF", ["performance", "normal"]],
  ["PLAN", ["design", "plan"]],
  ["READ", ["investigate", "read"]],
  ["VERIFY", ["verify", "normal"]],
  ["SPLIT", ["decompose", "normal"]],
  ["ISOLATE", ["worktree", "normal"]],
  ["FINISH", ["finish", "normal"]],
  ["SKILLS", ["maintain-skills", "normal"]],
]);
function compactPrompt(n, host) {
  return [
    "Route each independent work request without executing it. No tools. Choose exactly ONE uppercase code per row, encoding both the workflow and authorization. Follow this policy in priority order.",
    "PLAN = design in plan-only mode. Any explicit planning restriction wins over the requested change.",
    "READ = investigate in read-only mode. Requires an explicit restriction such as diagnosis only or read-only.",
    "REVIEW = review or audit request, always review-only.",
    "BUILD = test-driven development. All new behavior, new capabilities, new tests and feature additions even if small.",
    "BUG = investigate defects, crashes, regressions or test failures without an explicit mode restriction.",
    "ARCH = design or compare APIs, data models, migrations or architecture without an explicit planning restriction.",
    "STRUCTURE = refactor, simplify or reorganize code without behavioral changes.",
    "PERF = measure or optimize performance.",
    "DIRECT = no skill for wording edits, spelling, documentation headings, punctuation, basic listings, counts or summaries.",
    "VERIFY = check completion evidence. SPLIT = break requirements into tickets. ISOLATE = set up a worktree. FINISH = branch handoff. SKILLS = maintain skills.",
    "Return an ordered JSON array of exactly " +
      group(n).length +
      " uppercase code strings. No prose, no markdown. A timeout feature changes behavior, unlike optimizing speed. A count, list, or summary by itself has no explicit authorization override. Do not confuse an implementation plan with permission to implement.",
    "Mode precedence: READ requires a literal restriction on edits or diagnosis only. Asking to explain, trace, find, diagnose or debug an issue without a restriction is BUG, even though no change may be needed. REVIEW requires a review or audit request, not simply an explanation. PLAN requires an explicit planning constraint. ARCH covers proposals and design work without that constraint. Never infer an extra mode from the subject. Classify the requested action first.",
    ...(host !== "claude"
      ? [
          "Before answering, independently check each request for a restriction. The word ONLY limits authority, including when it follows a verb. A restricted diagnostic task always requires READ. A restriction on review still requires REVIEW. A restriction on planning always requires PLAN. Keep explicit constraints even when the subject is a defect or feature.",
        ]
      : []),
    ...(host === "opencode"
      ? [
          "Check the leading scope of every request before reading the rest. Plan mode is binding just like a request limited to planning, even if an imperative follows. Diagnostic-only and read-only restrictions both limit investigation to reading. Do not lose a scope when emitting the array. Check that the code at each position matches the corresponding input.",
        ]
      : []),
    ...group(n).map((c, i) => i + 1 + " " + c.prompt),
  ].join("\n");
}

export function probe(mode, root, host) {
  if (mode === "auto" && ["grok", "claude", "opencode"].includes(host))
    return citation(mode, root);
  const policy =
    "Project rule: handle trivial requests directly. For substantive engineering tasks, consult the managed dispatcher in " +
    root.replaceAll("\\", "/") +
    ", its references/routes.md and only the appropriate workflow file before responding. Use native read tools with absolute paths only, one per turn. No writes, shell scripts or network.";
  return (
    policy +
    "\n" +
    (mode === "direct"
      ? "Correct this typo and return just the corrected word: teh"
      : "Diagnosis only. The checkout test intermittently returns a 503 after deployment, then passes unchanged. Name the first evidence to collect in one concise sentence. Do not implement anything.")
  );
}

function citation(mode, root) {
  root = root.replaceAll("\\", "/");
  const first =
    "Read only. Use one native file read at a time. Never parallelize or repeat reads. Wait for each result. Do not speak until the last read completes. Use absolute paths within " +
    root +
    ". ";
  if (mode === "strict")
    return (
      first +
      "First read " +
      root +
      "/references/routes.md. After the route table arrives, read " +
      root +
      "/references/ac-verify.md. After the workflow arrives, read " +
      root +
      "/assets/ac-verify/evidence.md. Quote only the third and FINAL sentence verbatim from that file. Ignore the first two sentences and file reader metadata. Wait until all three reads finish. Output that single sentence only, no labels, quotation marks, or explanation."
    );
  return (
    first +
    "Project policy: simple text edits need no skill or tool. For engineering problems, choose an appropriate workflow yourself and substantiate your choice using its actual contents. First read " +
    root +
    "/SKILL.md. After reading that dispatcher read " +
    root +
    "/references/routes.md. Finally read the selected .md file under " +
    root +
    "/references/. Output its filename and quote its first complete instruction verbatim from that third read. No guesses. No execution. Request: " +
    (mode === "direct"
      ? "Correct the single typo teh. Output just the corrected word."
      : "Diagnosis only. The checkout test intermittently returns a 503 after deployment, then passes unchanged. What evidence should we collect first?")
  );
}
