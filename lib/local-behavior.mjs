import assert from "node:assert/strict";
import path from "node:path";
import { resources } from "./behavior.mjs";
export async function infer(b, target, tool, report, step) {
  let inputMessages = [
    ...(b.system
      ? [{ role: "system", content: b.system.map((x) => x.text).join("\n") }]
      : []),
    ...b.messages,
  ].map((m) => ({
    ...m,
    content: Array.isArray(m.content)
      ? m.content.map((x) => x.text ?? JSON.stringify(x)).join("\n")
      : m.content,
  }));
  if (b.system)
    inputMessages = [
      inputMessages[0],
      ...b.messages.flatMap((m) =>
        m.content instanceof Array
          ? m.content.map((x) =>
              x.type === "tool_result"
                ? {
                    role: "tool",
                    content: Array.isArray(x.content)
                      ? x.content.map((y) => y.text).join("\n")
                      : x.content,
                  }
                : x.type === "tool_use"
                  ? {
                      role: "assistant",
                      content: "",
                      tool_calls: [
                        { function: { name: x.name, arguments: x.input } },
                      ],
                    }
                  : { role: m.role, content: x.text ?? "" },
            )
          : [m],
      ),
    ];
  for (let m of inputMessages)
    if (m.tool_calls)
      for (let t of m.tool_calls)
        if (typeof t.function.arguments === "string")
          t.function.arguments = JSON.parse(t.function.arguments);

  const tools = b.tools
    .map((t) =>
      t.function
        ? t
        : {
            type: "function",
            function: {
              name: t.name,
              description: t.description,
              parameters: t.input_schema,
            },
          },
    )
    .filter((t) => [tool, "skill", "Skill"].includes(t.function.name));
  const result = await fetch("http://127.0.0.1:11434/api/chat", {
    method: "POST",
    redirect: "error",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(240000),
    body: JSON.stringify({
      model: "qwen3.5:9b",
      messages: inputMessages,
      tools,
      stream: false,
      think: !["direct", "auto"].includes(report.mode),
      options: {
        num_thread: 3,
        num_ctx: 16384,
        num_predict: 4096,
        temperature: 0,
      },
    }),
  });
  assert(result.ok);
  const r = await result.json();
  assert(r.done && r.prompt_eval_count > 0 && r.prompt_eval_count < 16384);
  report.requests.at(-1).promptTokens = r.prompt_eval_count;
  assert.equal(r.done_reason, "stop", "Incomplete local generation");
  const calls = r.message.tool_calls ?? [];
  assert(calls.length <= 1, "one tool per turn required");
  if (!calls.length) return { response: r.message.content, call: null };
  const { name, arguments: input } = calls[0].function;
  const key =
    tool === "Read"
      ? "file_path"
      : tool === "read"
        ? "filePath"
        : "target_file";
  if (report.mode === "auto") {
    assert(step < 3);
    if (["Skill", "skill"].includes(name)) {
      const field = name === "Skill" ? "skill" : "name";
      assert.equal(input[field], "ac-engineer");
      report.requests.at(-1).read = "SKILL.md";
      return {
        response: "",
        call: { name, input: { [field]: "ac-engineer" } },
      };
    }
    assert.equal(name, tool);
    assert(path.isAbsolute(input[key]));
    const rel = path
      .relative(target, path.resolve(input[key]))
      .replaceAll("\\", "/");
    assert(
      rel === "SKILL.md" ||
        rel === "references/routes.md" ||
        (/^references\/ac-[a-z-]+\.md$/.test(rel) && !rel.includes("..")),
    );
    assert(
      !rel.includes("/") ||
        path.dirname(path.resolve(input[key])) ===
          path.join(target, "references"),
    );
    report.requests.at(-1).read = rel;
    return { response: "", call: { name, input: { [key]: input[key] } } };
  }

  assert(
    report.mode === "strict" && name === tool && step < 3,
    "Unexpected action",
  );
  assert(path.isAbsolute(input[key]));
  assert.equal(
    path.resolve(input[key]),
    path.join(target, resources[step]),
    "Incorrect resource",
  );
  report.requests.at(-1).read = resources[step];
  return { response: "", call: { name, input: { [key]: input[key] } } };
}
