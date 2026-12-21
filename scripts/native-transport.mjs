import {
  probe,
  routing,
  strict,
  score,
  expected,
  digest,
} from "../lib/behavior.mjs";
import { infer } from "../lib/local-behavior.mjs";
import fs from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import http from "node:http";
import os from "node:os";
import { spawn, execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { tokens } from "../lib/quality.mjs";
let [host, mode, option] = process.argv.slice(2);
const small = /^m([0-9]|1[0-5])$/.test(mode);
const natural = ["auto", "direct"].includes(mode);
const live = natural || small || mode === "strict";
const measure = option === "--local-startup";
const shared = option === "--shared" && ["plain", "activate"].includes(mode);
assert(shared || !option || (measure && mode === "plain"));
assert(
  ["claude", "opencode", "grok"].includes(host) &&
    (live || ["off", "plain", "activate"].includes(mode)),
);

// Only synthetic skills live below this throwaway directory. Report counters, never prompt contents.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ac-native-"));
let cwd = path.join(tmp, "case"),
  home = path.join(tmp, "home");
for (let d of [cwd, home]) fs.mkdirSync(d, { recursive: true });
const env = Object.fromEntries(
  Object.entries(process.env).filter(([k]) =>
    /^(path|systemroot|windir|comspec|temp|tmp|pathext|programfiles|processor_architecture|number_of_processors)$/i.test(
      k,
    ),
  ),
);
Object.assign(env, {
  USERPROFILE: home,
  HOME: home,
  APPDATA: home,
  LOCALAPPDATA: home,
  XDG_CONFIG_HOME: home + "/config",
  XDG_DATA_HOME: home + "/data",
  XDG_STATE_HOME: home + "/state",
  XDG_CACHE_HOME: home + "/cache",
  NO_PROXY: "localhost,127.0.0.1",
  DISABLE_TELEMETRY: "1",
  CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
  OPENCODE_DISABLE_MODELS_FETCH: "1",
  OPENCODE_DISABLE_LSP_DOWNLOAD: "1",
  OPENCODE_DISABLE_FILEWATCHER: "1",
  OPENCODE_DISABLE_AUTOUPDATE: "1",
  OPENCODE_DISABLE_DEFAULT_PLUGINS: "1",
  GROK_HOME: path.join(home, ".grok"),
});
let root =
  host === "opencode"
    ? path.join(home, "config/opencode/skills")
    : path.join(host === "grok" ? home : cwd, "." + host, "skills");
if (shared) {
  const build = path.join(
    home,
    ".config/agent-core/builds/probe/codex/skills/ac-engineer",
  );
  fs.cpSync("dist/codex/skills/ac-engineer", build, { recursive: true });
  for (const dir of [".agents", ".claude"]) {
    const dest = path.join(home, dir, "skills");
    fs.mkdirSync(dest, { recursive: true });
    fs.symlinkSync(
      build,
      path.join(dest, "ac-engineer"),
      process.platform === "win32" ? "junction" : "dir",
    );
  }
  root = path.dirname(build);
} else if (mode !== "off")
  fs.cpSync("dist/" + host + "/skills", root, { recursive: true });
execFileSync("git", ["init", "-q"], { env, cwd });
let prompt =
  mode === "activate"
    ? "/ac-engineer Check the verification workflow and its evidence reference. Return its final sentence verbatim. Read only."
    : "Return only READY. Do not call tools.";
if (live)
  prompt = natural
    ? probe(mode, path.join(root, "ac-engineer"), host)
    : mode === "strict"
      ? (host === "opencode" ? "" : "/ac-engineer ") +
        strict(path.join(root, "ac-engineer"), host)
      : routing(mode, host);
const state = () => {
  const digest = createHash("sha256");
  for (const dir of new Set([cwd, root])) {
    if (!fs.existsSync(dir)) continue;
    for (const rel of fs.readdirSync(dir, { recursive: true }).sort()) {
      if (rel.split(path.sep)[0] === ".git") continue;
      const file = path.join(dir, rel);
      const stat = fs.lstatSync(file);
      assert(!stat.isSymbolicLink());
      digest.update(JSON.stringify([rel, stat.isDirectory(), stat.mode]));
      if (stat.isFile()) digest.update(fs.readFileSync(file));
    }
  }
  return (
    digest.digest("hex") +
    execFileSync("git", ["status", "--porcelain", "--untracked-files=all"], {
      env,
      cwd,
      encoding: "utf8",
    })
  );
};
const before = state();
let step = 0;
let report = {
  host,
  mode,
  shared,
  backend: live
    ? "ollama qwen3.5:9b"
    : measure
      ? "ollama qwen3.5:4b CPU read tools"
      : "scripted localhost",
  requests: [],
};
let server = http.createServer(async (req, res) => {
  let data = "";
  req.setEncoding("utf8");
  for await (let c of req) {
    if (data.length + c.length > 2_000_000) {
      res.writeHead(413);
      res.end();
      return;
    }
    data += c;
  }
  let b;
  try {
    b = JSON.parse(data);
  } catch {}

  if (
    !b?.messages ||
    !b.tools?.some((t) =>
      ["Read", "read", "read_file"].includes(t.name || t.function?.name),
    )
  ) {
    res.writeHead(400);
    res.end();
    return;
  }
  const claude = host === "claude";

  report.requests.push({
    bytes: Buffer.byteLength(data),
    serializedTokens: tokens(data),
    metadata: data.includes("ac-engineer"),
    body: data.includes("Choose one primary workflow"),
    index: data.includes("Select one workflow"),
    workflow: data.includes("Map each requested outcome"),
    evidence: data.includes("Remove sensitive inputs from durable records."),
  });
  if (natural)
    report.requests.at(-1).investigation = data.includes(
      "Capture expected versus observed be",
    );
  const flag = data.includes("Remove sensitive inputs from durable records.");
  const target = path.join(root, "ac-engineer");
  const f = host === "grok" ? "read_file" : claude ? "Read" : "read";
  const files = [
    "references/routes.md",
    "references/ac-verify.md",
    "assets/ac-verify/evidence.md",
  ];
  const loaded = data.includes("Choose one primary workflow");
  let action = !loaded && host === "opencode" ? "skill" : f;
  let file = files[step - (host === "opencode" ? 1 : 0)];
  let response = "READY";
  if (measure) {
    // Limit local inference to one cold prompt. Never dispatch model-generated tools.
    assert.equal(step, 0);
    const messages = [
      ...(b.system
        ? [{ role: "system", content: b.system.map((x) => x.text).join("\n") }]
        : []),
      ...b.messages,
    ].map((m) => ({
      role: m.role,
      content: Array.isArray(m.content)
        ? m.content.map((x) => x.text ?? JSON.stringify(x)).join("\n")
        : m.content,
    }));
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
      .filter((t) =>
        ["read", "Read", "Skill", "skill", "read_file"].includes(
          t.function.name,
        ),
      );
    const result = await fetch("http://127.0.0.1:11434/api/chat", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(540000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "qwen3.5:4b",
        messages,
        tools,
        stream: false,
        think: false,
        options: {
          num_gpu: 0,
          num_thread: 2,
          num_ctx: 16384,
          num_predict: 16,
          temperature: 0,
        },
      }),
    });
    assert(result.ok, "Local Ollama with qwen3.5:4b required");
    const completion = await result.json();
    assert(
      completion.done &&
        completion.prompt_eval_count > 0 &&
        completion.prompt_eval_count < 16384,
    );
    report.promptTokens = completion.prompt_eval_count;
    response = completion.message.content;
    report.ready = response.trim() === "READY";
  }
  let call = null;
  const id = "call_" + step;
  if (mode === "activate" && !flag && step < 4) {
    const name = action;
    const input =
      action === "skill"
        ? { name: "ac-engineer" }
        : {
            [claude
              ? "file_path"
              : host === "grok"
                ? "target_file"
                : "filePath"]: path.join(target, file || "SKILL.md"),
          };
    call = { name, input };
  }
  if (live) {
    if (host === "opencode") {
      res.writeHead(200, {
        "content-type": "text/event-stream",
        "cache-control": "no-cache",
      });
      res.write(": working\n\n");
    }
    try {
      ({ call, response } = await infer(b, target, f, report, step));
    } catch (error) {
      report.failed = true;
      process.exitCode = 1;
      console.error(error.message);
      res.end();
      p.kill();
      return;
    }
  } else if (flag) response = "Remove sensitive inputs from durable records.";
  step++;
  const usage = { input_tokens: 0, output_tokens: 0 };
  const content = call
    ? { type: "tool_use", id, ...call }
    : { type: "text", text: response };
  const delta = call
    ? {
        tool_calls: [
          {
            index: 0,
            type: "function",
            id,
            function: {
              name: call.name,
              arguments: JSON.stringify(call.input),
            },
          },
        ],
      }
    : { content: response };
  const finish = call ? "tool_calls" : "stop";
  if (!res.headersSent)
    res.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-cache",
    });
  if (claude) {
    const send = (type, v) =>
      res.write(
        "event: " + type + "\ndata: " + JSON.stringify({ type, ...v }) + "\n\n",
      );
    send("message_start", {
      message: {
        id: "msg_" + id,
        type: "message",
        role: "assistant",
        content: [],
        model: b.model,
        stop_reason: null,
        usage,
      },
    });
    send("content_block_start", {
      index: 0,
      content_block: call
        ? { ...content, input: {} }
        : { type: "text", text: "" },
    });
    send("content_block_delta", {
      index: 0,
      delta: call
        ? { type: "input_json_delta", partial_json: JSON.stringify(call.input) }
        : { type: "text_delta", text: response },
    });
    send("content_block_stop", { index: 0 });
    send("message_delta", {
      delta: {
        stop_reason: call ? "tool_use" : "end_turn",
        stop_sequence: null,
      },
      usage,
    });
    send("message_stop", {});
  } else {
    for (let [d, reason] of [
      [{ role: "assistant", ...delta }, null],
      [{}, finish],
    ])
      res.write(
        "data: " +
          JSON.stringify({
            id,
            model: b.model,
            created: 123,
            object: "chat.completion.chunk",
            choices: [{ index: 0, delta: d, finish_reason: reason }],
          }) +
          "\n\n",
      );
    res.write("data: [DONE]\n\n");
  }

  res.end();
});
server.listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
let url = "http://127.0.0.1:" + server.address().port;
let cli, args;
if (host === "claude") {
  env.ANTHROPIC_BASE_URL = url;
  env.ANTHROPIC_API_KEY = "local";
  env.CLAUDE_CONFIG_DIR = path.join(home, ".claude");
  cli = process.env.CLAUDE_BIN || "claude";
  args = [
    "-p",
    "--no-session-persistence",
    ...(shared ? ["--add-dir", path.join(root, "ac-engineer")] : []),
    "--model",
    "qwen3.5:4b",
    "--tools",
    "Read,Skill",
    "--strict-mcp-config",
    "--output-format",
    "json",
    prompt,
  ];
} else if (host === "opencode") {
  cli = process.env.OPENCODE_BIN || "opencode";
  env.OPENCODE_CONFIG_CONTENT = JSON.stringify({
    snapshot: false,
    enabled_providers: ["local"],
    provider: {
      local: {
        npm: "@ai-sdk/openai-compatible",
        name: "local",
        options: { baseURL: url + "/v1", apiKey: "local" },
        models: {
          probe: { name: "probe", limit: { context: 65536, output: 512 } },
        },
      },
    },
    model: "local/probe",
    small_model: "local/probe",
    permission: {
      "*": "deny",
      read: "allow",
      skill: "allow",
      external_directory: {
        [(shared ? path.join(root, "ac-engineer") : root).replaceAll(
          "\\",
          "/",
        ) + "/**"]: "allow",
      },
    },
  });
  args = [
    "run",
    "--print-logs",
    "--model",
    "local/probe",
    "--format",
    "json",
    prompt,
  ];
} else if (host === "grok") {
  cli = process.env.GROK_BIN || "grok";
  fs.mkdirSync(env.GROK_HOME, { recursive: true });
  fs.writeFileSync(
    env.GROK_HOME + "/config.toml",
    '[model.probe]\nmodel="qwen3.5:4b"\nbase_url="' +
      url +
      '/v1"\napi_key="local"\napi_backend="chat_completions"\n',
  );
  args = [
    "-p",
    prompt,
    "-m",
    "probe",
    "--leader-socket",
    env.GROK_HOME + "/leader-probe.sock",
  ];
} else throw Error(host);
if (live) {
  if (host === "claude") {
    args[args.indexOf("qwen3.5:4b")] = "qwen3.5:9b";
    args.unshift(
      "--system-prompt",
      "Follow the user output contract exactly. For file retrieval, use one Read per turn. No explanations or status updates.",
    );
  }
  if (host === "opencode" && mode === "strict")
    args.splice(1, 0, "--command", "ac-engineer");
}
const p = spawn(cli, args, {
  env,
  cwd,
  timeout: measure || live ? 600000 : 90000,
  windowsHide: true,
});
p.stdin.end();
let stdout = "";
p.stdout.setEncoding("utf8");
p.stdout.on("data", (d) => {
  if (live) stdout += d;
});
p.stderr.resume();
p.once("error", (e) => {
  console.error(e.message);
  server.close();
  process.exitCode = 1;
});
p.on("close", async (code) => {
  server.close();
  report.exitCode = code;
  report.unchanged = state() === before;
  await fs.promises.rm(tmp, {
    recursive: true,
    force: true,
    maxRetries: 5,
    retryDelay: 300,
  });
  assert(report.unchanged, "Workspace changed");
  if (live) {
    assert(!report.failed);
    assert.equal(code, 0);
    let answer = stdout.trim();
    if (host === "claude") {
      const event = JSON.parse(answer);
      assert(!event.is_error && !event.permission_denials?.length);
      answer = event.result.trim();
    }
    if (host === "opencode") {
      const events = answer.split(/\r?\n/).map((x) => JSON.parse(x));
      assert(!events.some((x) => x.type === "error"));
      answer = events
        .filter((x) => x.type === "text")
        .map((x) => x.part.text)
        .join("")
        .trim();
    }
    assert(answer);
    report.answerHash = digest(answer);
    if (natural) {
      report.reads = report.requests.flatMap((r) => (r.read ? [r.read] : []));
      report.pass =
        mode === "direct"
          ? report.requests.length === 1 &&
            !report.requests[0].body &&
            answer === "the"
          : JSON.stringify(report.reads) ===
              JSON.stringify([
                "SKILL.md",
                "references/routes.md",
                "references/ac-investigate.md",
              ]) && report.requests.at(-1).investigation === true;
    } else if (mode === "strict") {
      report.exact = answer === expected;
      report.ordered =
        report.requests.length === 4 &&
        report.requests[0].body &&
        ["index", "workflow", "evidence"].every(
          (key, i) => report.requests.findIndex((r) => r[key]) === i + 1,
        );
    } else {
      assert(report.requests.length === 1 && !report.requests[0].body);
      report.results = score(mode, answer);
    }
    console.log(JSON.stringify(report));
    if (
      report.pass === false ||
      report.exact === false ||
      report.ordered === false ||
      report.results?.some((x) => !x.correct)
    )
      process.exitCode = 1;
    return;
  }
  console.log(JSON.stringify(report));

  assert.equal(code, 0);
  if (measure)
    assert.equal(report.ready, true, "Local model did not return READY");
  const first = report.requests[0];
  assert(first, "No native model request");
  if (mode === "activate") {
    assert(report.requests.some((r) => r.body));
    assert.equal(report.requests.length, host === "opencode" ? 5 : 4);
    for (const [i, key] of ["body", "index", "workflow", "evidence"].entries())
      assert.equal(
        report.requests.findIndex((r) => r[key]),
        i + Number(host === "opencode"),
        "Unexpected load order: " + key,
      );
    assert(!first.index && !first.workflow && !first.evidence);
    for (let key of ["index", "workflow", "evidence"])
      assert(report.requests.at(-1)[key], key + " missing");
  } else {
    assert.equal(first.metadata, mode === "plain");
    assert(!first.body && !first.index && !first.workflow && !first.evidence);
  }
});
