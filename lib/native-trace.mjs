import assert from "node:assert/strict";
const sentence = "Remove sensitive inputs from durable records.";
const files = [
  "references/routes.md",
  "references/ac-verify.md",
  "assets/ac-verify/evidence.md",
];
export function inspect(host, mode, events) {
  assert(["plain", "activate", "direct", "auto", "routing"].includes(mode));
  const reads = [];
  let answer, usage;
  for (const e of events) {
    if (host === "codex") {
      assert.notEqual(e.type, "turn.failed");
      if (e.type === "item.completed") {
        if (e.item.type === "command_execution") {
          assert.equal(e.item.exit_code, 0);
          assert.match(
            e.item.command,
            /^(?:"[^"]*pwsh\.exe" -Command ")?Get-Content(?: -(?:Raw|LiteralPath))* '[^'\r\n]+'(?: -Raw)?"?$/i,
          );
          reads.push(
            e.item.command
              .replaceAll("\\\\", "/")
              .replaceAll("\\", "/")
              .replace(/\s+-Raw"?$/i, "")
              .replace(/['"]+$/, ""),
          );
        } else if (e.item.type === "agent_message") answer = e.item.text;
        else assert(["error", "reasoning"].includes(e.item.type));
      }
      if (e.type === "turn.completed") usage = e.usage;
    } else if (host === "cursor") {
      if (e.type === "tool_call" && e.subtype === "completed") {
        const tool = e.tool_call.readToolCall;
        assert(tool?.result.success);
        reads.push(tool.args.path.replaceAll("\\", "/"));
      }
      if (e.type === "result") {
        assert.equal(e.subtype, "success");
        assert(!e.is_error);
        answer = e.result;
        usage = e.usage;
      }
    } else {
      assert.equal(host, "antigravity");
      const s = e.step_update;
      if (s?.tool_name) {
        assert.equal(s.tool_name, "read_file");
        assert(["ACTIVE", "DONE"].includes(s.state));
        if (s.state === "DONE") {
          assert.match(s.tool_info.output, /[1-9]\d* bytes/);
          reads.push(s.tool_info.parameters.Path.replaceAll("\\", "/"));
        }
      }
      const result = e.result ?? e;
      if (result.status) {
        assert.equal(result.status, "SUCCESS");
        assert(!result.denied_actions?.length, "Denied action");
        answer = result.response;
        usage = result.usage;
      }
    }
  }
  assert(answer?.trim(), "Wrong answer (empty)");
  const expected =
    mode === "direct"
      ? "the"
      : mode === "plain"
        ? "READY"
        : mode === "activate"
          ? sentence
          : null;
  if (expected) assert(answer.trim().endsWith(expected), "Wrong answer");
  let paths = [];
  if (mode === "activate")
    paths = host === "antigravity" ? ["SKILL.md", ...files] : files;
  if (mode === "auto")
    paths = [
      "SKILL.md",
      "references/routes.md",
      "references/ac-investigate.md",
    ];
  if (mode === "auto" && reads.length === 4)
    paths.push("assets/ac-investigate/runtime-forensics.md");
  assert.equal(reads.length, paths.length);
  for (const [i, file] of paths.entries())
    assert(reads[i].endsWith("/ac-engineer/" + file), "Unexpected path");
  const input = usage.input_tokens ?? usage.inputTokens;
  assert(Number.isSafeInteger(input) && input > 0);
  return {
    host,
    mode,
    input,
    cacheRead:
      usage.cache_read_tokens ??
      usage.cached_input_tokens ??
      usage.cacheReadTokens,
    output: usage.output_tokens ?? usage.outputTokens,
    reads: paths,
    ...(expected
      ? { exact: answer.trim() === expected, endsWithExpected: true }
      : {}),
  };
}
