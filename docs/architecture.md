# Execution model

The skill directory owns each workflow. routing.config.json drives reference classification and validates router coverage. The generated index contains trigger descriptions. The runtime reads natural language instructions. The deterministic evaluator measures the reference classifier separately.

The compiler emits portable, self-contained files under dist. Minimal mode inlines each selected workflow as a distinct reference, rewrites secondary resource paths and generates routes.md. Only one SKILL.md exists per minimal adapter. Explicit and adaptive modes generate twelve SKILL.md files. Codex policy lives in agents/openai.yaml. Claude and Grok explicit wrappers use disable-model-invocation. Cursor rules remain optional. OpenCode uses the standard skill layout. Antigravity uses a root manifest for compatibility with the tested CLI.

The installer materializes only selected skill files, keyed by their content digest. Discovery paths link to the immutable build. Rebuilds of dist cannot mutate an installed version. Host settings own permissions and model choice. The repository inherits models, disables Fast and never starts a reviewer or a paid fallback.

Budgets use the maximum of o200k_base and cl100k_base. The individual, aggregate, reference and router limits are build gates. Ordinary and complex session targets require native telemetry. Similarity screening combines term cosine and bigram Jaccard. Review cases above the configured threshold. Prompt fixtures complement lexical screening. No external embeddings are used.
