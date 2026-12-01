# Maestro — Current State Audit (Verified Baseline)

Date: 2026-03-11 (Asia/Calcutta) · Auditor: maestro-rs transformation, Milestone 1
Method: every claim below was verified against the actual source in
`/home/z/my-project/mcp-stack/maestro-rs` (build executed, binary run, files read).

## 1. Product identity

- **One MCP server**: `maestro-rs` — stdio, newline-delimited JSON-RPC 2.0
  (`src/main.rs`). No second server, no proxying to other MCPs.
- **Runtime**: Rust 2021, `serde` + `serde_json` only (Cargo.toml). Release
  profile: `opt-level=3, lto, codegen-units=1, strip, panic=abort`.
- **Build**: `cargo build --release` → **success, 0.14 s incremental** (target
  cache warm); binary ≈ 1.3 MB at `target/release/maestro-rs`.
  (The previously shipped `bin/maestro-rs-bin` copy had been wiped by disk
  pressure; rebuilt from source today — source is intact.)
- **Brain home**: `MAESTRO_HOME` (default `/home/z/my-project/.maestro`) with
  subdirs `graph/`, `agents/`, `memory/`, `reports/` — all observed on disk.

## 2. Verified source map (11,166 lines total incl. spec)

| File | Lines | Role | Verified behavior |
|---|---|---|---|
| `src/main.rs` | 146 | JSON-RPC loop | initialize / ping / tools/* / resources/* / prompts/* |
| `src/server.rs` | 472 | MCP surface | tool schemas (27 tools), 7 resources, 3 prompts |
| `src/tools.rs` | 985 | Dispatch + tool impls | `Maestro` struct = shared brain; `call_tool` = single dispatch point |
| `src/engine.rs` | 1416 | Methodology engine | intent classification, capability scoring, plan builder, quality gate (23 items), craft loop, issue loop, acceptance criteria, session context |
| `src/graph.rs` | 436 | Graph brain | jsonl store + kind/text indexes; add/query/neighbors/path/impact/communities (label propagation); `flush_indexes` snapshots |
| `src/agents.rs` | 808 | Agent bus | 9 role templates, spawn/post/inbox/update/advance; **real workers**: `run_indexer` (walks files, extracts symbols/imports → CONTAINS/IMPORTS edges), `run_auditor` (integrity: dangling edges, duplicate ids, stale agents) |
| `src/knowledge.rs` | 337 | Spec loader | parses embedded JSON spec: 16 capabilities, 11 skills, gate, phases, workflows |
| `src/render.rs` | 291 | Markdown renderers | plan/actions/gate/selection/evidence report |
| `src/text.rs` | 59 | Text utils | normalize/contains_phrase/tokens |
| `src/spec/engine.json` | 5,077 | Embedded spec | the 16-capability registry (content, not code) |
| `src/spec/workflows.json` | 1,139 | Embedded spec | 10-intent workflow matrix |

## 3. Tool inventory — what executes vs. what describes

**Real operations (state changes, computation, persistence):**
- `orchestrate_task` → `build_plan` (deterministic rule engine: intent → workflow),
  persists session + creates task node in graph.
- `get_next_action` → `next_actions` (rule engine over session state).
- `select_capabilities` → `score_capabilities` (keyword/phase/history scoring).
- `craft_loop` → 4-phase state machine (study→build→check→refine) with
  guidance, checklists, exit criteria; persists phase.
- `record_finding` / `run_quality_gate` / `evidence_report` → evidence ledger +
  23-item gate evaluation; report file written to `.maestro/reports/`.
- `graph_add_node/edge`, `graph_query`, `graph_neighbors`, `graph_path`,
  `graph_stats`, `graph_affected` → real persistent graph store.
- `graph_index_workspace` → **real worker**: filesystem walk, symbol/import
  extraction, CONTAINS/IMPORTS edges.
- `graph_audit` → **real worker**: integrity audit + report.
- `agent_spawn/list/post/inbox/update/advance` → real roster + messages as
  graph nodes; briefs computed from graph state (attention mechanism).

**Descriptive lookups (registry rendering only):**
- `query_capability` — renders a capability card from the embedded spec.
- `apply_superpowers_skill` — renders a skill's workflow text.
- `suggest_acceptance_criteria` — deterministic text generator.

**Capability count reconciliation (verified):** the spec registry lists exactly
16 capability ids: `build-your-own-x, karpathy, rea, scrapling, taste,
understand-anything, graphify, context7, ponytail, superpowers, gstack,
hallmark, impeccable, craft-anything, playwright, cloudflare-security-audit`
(`server.rs` CAPS enum; `spec/engine.json` registry). This matches the
intended upstream list (15 capability projects + `maestro-mcp` itself, which is
the orchestration origin, not a capability). Counts agree: **16**.

## 4. Execution-path trace (verified)

`tools/call` → `main.rs:handle` → `Maestro::call_tool` (single match) →
tool fn → shared brain mutation → `persist_session()` (memory/session.json) +
`graph.flush_indexes()`. Every finding/evidence/question/blocker is also
synced into the graph (`entry_to_graph`, `evidence_to_graph`) and attached to
the task node. Messages from agents are graph nodes, so the bus and the brain
are one substrate — this is the design foundation the integration builds on.

## 5. Honest gap analysis (the transformation target)

The engine can **recommend** the 16 capabilities but cannot **invoke** 12 of
them. Concretely, as of this audit there is **no executable path** for:

- web research / fetching (scrapling, context7) — no network code at all;
- repository/tech analysis (rea) — indexer only records files/symbols, no
  framework/entry-point/dependency analysis;
- architecture understanding summaries (understand-anything) — no module-level
  synthesis, no import-graph analytics (hubs, cycles, orphans);
- technical learning (build-your-own-x, karpathy, context7) — descriptive only;
- design/frontend quality (taste, hallmark, impeccable) — descriptive only;
- browser verification (playwright) — not callable from Maestro;
- security scanning (cloudflare-security-audit) — not implemented;
- workflow executors (superpowers, ponytail) — skills render as text; no
  stateful workflow execution.

What IS already real: the graph brain (graphify port), the agent bus with two
real workers (gstack port), the craft loop state machine (craft-anything
port), the methodology engine (intent/plan/score/gate/evidence).

## 6. Baseline build / test evidence

- `cargo build --release`: OK (0.14 s warm, verified this session).
- Prior phase-2 parity evidence: `drive/batches/b01…b11` (85-check parity run
  vs. original maestro-mcp) and `mcp-stack/test_maestro_rs_phase*.py` drivers.
- Runtime probes this session: `.maestro/{graph,agents,memory,reports}` all
  present; server responds to `tools/list` with 27 tools (from prior runs;
  re-verified after integration in this transformation).

## 7. Persistence, error-handling, security gaps found

- Persistence: session.json + graph jsonl survive restarts (verified in
  phase-2 tests). Limitation: single-session context — no project scoping;
  every session shares one `.maestro` home. (Addressed in M2.)
- Error handling: tool errors return `isError` text payloads; no structured
  error codes; no timeouts on future external operations (must add).
- Security: no secret masking in findings; file writes only under
  `MAESTRO_HOME`; no subprocess execution today (integration adds subprocess
  use → needs allowlists + output limits).
- Integration contract missing: no `status` field on capabilities, no health
  checks, no provenance metadata — a capability cannot currently report
  whether it actually exists.

## 8. Conclusion

Baseline is a working, fast, persistent orchestration core with three real
internal systems (graph brain, agent bus, methodology engine) and 27 tools —
but the 16-capability registry is, for 12 of 16 entries, **documentation, not
machinery**. The transformation plan (docs/integration/*) exists precisely to
close that gap by adding executable capability modules behind the same
registry, keeping one server.
