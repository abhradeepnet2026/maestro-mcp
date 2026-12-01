# Unified Capability Architecture

How the 16 upstream capabilities became real executable modules inside one
Maestro MCP server. Verified against the source as of 2026-03-11.

## 1. One server, one brain, real executors

```
stdio JSON-RPC (main.rs)
   └─ Maestro (tools.rs) — the shared brain:
       ├─ Knowledge      — embedded spec (16 capabilities, 11 skills, gate)
       ├─ SessionContext — persistent session (findings, evidence, usage)
       ├─ GraphStore     — the graph brain (jsonl + indexes, restart-safe)
       └─ AgentBus       — the crew (roster + messages as graph nodes)
            │
            ▼
      capabilities.rs — THE REGISTRY (CapabilitySpec)
       16 entries; every entry carries upstream ids, truthful status,
       external requirements, and (where applicable) an Executor:
            Executor = fn(&Path, &Value) -> Outcome
            │
            ├─ analyze.rs    → rea, understand-anything
            ├─ research.rs   → scrapling, context7
            ├─ security.rs   → cloudflare-security-audit
            ├─ design.rs     → taste, hallmark, impeccable, karpathy, ponytail
            ├─ browser.rs    → playwright (native bridge to local Chromium)
            ├─ workflows.rs  → superpowers (state machines), build-your-own-x
            ├─ graph.rs      → graphify (live subsystem)
            ├─ agents.rs     → gstack (live subsystem)
            └─ engine.rs     → craft-anything (live subsystem)
```

The registry and the executable are the same object: `capabilities::run(home,
id, args)` dispatches straight to the module function. There is no separate
descriptive layer that could claim a capability exists without one.

## 2. The capability contract

Every executor returns a structured `Outcome`:

```rust
Outcome { capability, ok, status, summary, findings: Vec<Finding>,
          artifacts: Vec<String>, duration_ms }
Finding  { severity: high|medium|low|info, title, detail, path, line }
```

- `status` ∈ `ok | unavailable | error` — externals report `unavailable` with
  a diagnostic, never a fake success.
- The tool wrapper (`record_run`) persists every run into the brain:
  session finding + usage history entry, a `capabilityRun` graph node with
  full `outcome` JSON and upstream provenance, `ran` edge from the task node,
  and `reference` nodes for captured web/docs references.
- Live subsystems (graphify/gstack/craft-anything) have no pure executor by
  design — they are exercised through their own tools and by the selfcheck.

## 3. Task-oriented tools (39 total, one server)

12 new tools map to the capabilities; none exposes an upstream project's
original MCP interface: `capability_status`, `capability_selfcheck`,
`analyze_repository`, `understand_codebase`, `research_web`, `resolve_docs`,
`security_scan`, `review_design`, `review_simplicity`, `workflow_run`,
`build_pattern`, `browser_check`. The baseline 27 tools are unchanged
(additively: `orchestrate_task` now also renders the composed execution plan).

## 4. Composition, not pipelines

`capabilities::compose(intent)` maps each of the 10 intents to an ordered,
justified set of executable capabilities (e.g. bugfix → understand_codebase →
graph impact → systematic-debug workflow → browser_check). The Craft loop
(Study→Build→Check→Refine) and the workflow state machines re-enter freely;
nothing forces a fixed sequence. Workflow steps refuse to advance without
artifact evidence, and completions are recorded as VERIFIED evidence.

## 5. Verification loop (selfcheck)

`capability_selfcheck` executes every capability against a representative
fixture (written idempotently under `.maestro/selfcheck/`): scanners find
planted issues, a full brainstorm cycle completes with artifacts, network
capabilities fetch real pages or degrade honestly, the browser drives a real
Chromium, and live graph/crew/craft roundtrips run. Results are recorded to
`.maestro/evidence/selfcheck-<ts>.jsonl` and exported machine-readably to
`.maestro/capabilities.json` (which also feeds the product landing page).
Current status: **17/17 PASS** (2026-03-11 run).
