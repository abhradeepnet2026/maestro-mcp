# Shared Context, Memory and Persistence

## Model

One brain home (`MAESTRO_HOME`, default `/home/z/my-project/.maestro`):

```
.maestro/
  graph/           nodes.jsonl, edges.jsonl, index/{kind,text}.json, stats.json
  agents/          roster + messages (the crew)
  memory/          session.json, task_node, workflow.json (workflow state machine)
  reports/         evidence reports (markdown)
  evidence/        selfcheck-<ts>.jsonl ledgers
  capabilities.json  machine-readable live status export
  selfcheck/       representative fixture project
  artifacts/       browser screenshots
  bin/             browser_probe.js (the Playwright bridge script)
```

## What survives what

| Scope | Mechanism | Survives |
|---|---|---|
| Within a tool call | in-memory `Maestro` struct | — |
| Across tool calls / process restarts | jsonl stores + `persist_session()` on every mutation | process restarts |
| Cross-session | the graph brain keeps findings/evidence/decisions/questions as nodes attached to task nodes; evidence ledgers + reports on disk | sessions |

Every mutation flushes indexes immediately (graph), appends a line (nodes/
edges), or rewrites a small file (session, workflow) — crash-safe by
append-logging.

## Provenance discipline

- `ContextEntry` carries `capability` (who produced it) and `phase`.
- `EvidenceEntry` distinguishes VERIFIED / NOT-VERIFIED / FAILED — the gate
  treats absence of evidence as unknown, never as pass.
- `capabilityRun` graph nodes embed the full structured `outcome` JSON plus
  `upstream` ids, so any finding can be traced to the capability and upstream
  project that produced it.
- `reference` nodes keep web/docs provenance (url, title, snippet, via-tool).

## Isolation limits (honest)

The current model is **single-project**: one brain home per deployment. Use
`MAESTRO_HOME` per project directory for scoping (the integration tests do
exactly this — `/tmp/maestro-*` homes). Cross-project isolation is therefore
available by configuration, not enforced centrally; documented as a boundary.

## Security notes

- Secrets discovered by the security scanner are masked before entering any
  output, finding, node or log (`AKIA…***`).
- Subprocess use is confined to an allowlist (`curl`, `node`) with fixed argv
  shapes, hard timeouts and output caps (`capabilities::run_command`).
- Filesystem writes are confined to `MAESTRO_HOME` (plus user-specified scan
  targets, read-only).
