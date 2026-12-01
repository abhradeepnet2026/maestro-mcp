# Maestro MCP

**The Master Software Development Instructions, executable — now one unified Rust MCP server.**

Maestro began as an orchestration layer that *described and recommended* 16 upstream capability projects. It is now a **single MCP server** — `maestro-rs` (Rust, `serde`/`serde_json` only, ≈1.6 MB static binary) — that **executes** the useful functionality of those projects internally. One product, one MCP server: nothing else to install, register or connect.

```
Research ↔ Understand ↔ Clarify ↔ Plan ↔ Design ↔ Build ↔ Test ↔ Audit ↔ Review ↔ Refine
                ↳ continuous loop:  Study → Build → Check → Refine  ↲
```

The TypeScript orchestration server that preceded this rewrite is preserved in git history; the verified story of the transformation is in [docs/audit/current-state.md](docs/audit/current-state.md).

## What is inside

Three live subsystems form the brain; 16 upstream capabilities execute behind one registry with truthful status.

- **The graph brain** (Graphify port) — a persistent knowledge graph (jsonl stores + indexes, restart-safe) that doubles as shared memory and the agent communication bus. Findings, evidence, decisions, agent messages and capability runs are all graph nodes with provenance.
- **The agent crew** (gstack port) — 9 role templates, spawn/post/inbox/advance with real internal workers (workspace indexer, integrity auditor); briefs are computed from live graph state (the attention mechanism).
- **The methodology engine** (Craft Anything port + Master Instructions) — intent classification, explainable capability scoring, a 10-intent workflow matrix, the 4-phase craft loop with exit criteria, a 23-item evidence quality gate across 9 categories, and an honest evidence report.
- **The capability registry** (new) — every one of the 16 upstream projects mapped to a real executor behind task-oriented tools, with `implemented / partially_implemented / unavailable / not_integrated` status, explicit external requirements, and a selfcheck that must pass before any capability may report `implemented`.

## Tools (39, one server)

- **Methodology & orchestration (12)** — `orchestrate_task`, `get_next_action`, `select_capabilities`, `query_capability`, `apply_superpowers_skill`, `craft_loop`, `record_finding`, `issue_loop`, `run_quality_gate`, `evidence_report`, `get_context`, `suggest_acceptance_criteria`
- **Graph brain (9)** — `graph_add_node`, `graph_add_edge`, `graph_query`, `graph_neighbors`, `graph_path`, `graph_stats`, `graph_affected`, `graph_index_workspace`, `graph_audit`
- **Agent crew (6)** — `agent_spawn`, `agent_list`, `agent_post`, `agent_inbox`, `agent_update`, `agent_advance`
- **Executable capabilities (12)** — `capability_status`, `capability_selfcheck`, `analyze_repository` (REA), `understand_codebase` (Understand Anything), `research_web` (Scrapling mission), `resolve_docs` (Context7), `security_scan` (Cloudflare Security Audit), `review_design` (Taste + Hallmark + Impeccable), `review_simplicity` (Karpathy + Ponytail), `workflow_run` (Superpowers), `build_pattern` (Build Your Own X knowledge), `browser_check` (Playwright bridge)

Every capability execution returns a structured outcome (`ok`, `status`, `summary`, `findings[]`, `artifacts[]`, `durationMs`) and is recorded in the brain as a `capabilityRun` graph node with upstream provenance. Externals report `unavailable` with a diagnostic — never a fake success.

## Install (one server, one registration)

```bash
cargo build --release        # → target/release/maestro-rs
```

Register in any MCP client (`.mcp.json`):

```json
{ "mcpServers": { "maestro": {
    "command": "/path/to/maestro-rs/target/release/maestro-rs",
    "env": { "MAESTRO_HOME": "/path/to/.maestro" }
} } }
```

Verify after install: `tools/list` → 39 tools; `capability_selfcheck` → 17/17 PASS (as recorded in this environment).

No upstream MCP server, plugin or repository needs to be installed, cloned or running for the integrated capabilities.

## Honest external requirements

| Requirement | Used by | Behavior when missing |
|---|---|---|
| none | 13 of 16 capabilities (in-binary) | — |
| network + system `curl` | `research_web`, `resolve_docs` | structured `unavailable` |
| node runtime + `playwright` package + Chromium | `browser_check` | structured `unavailable` with diagnostic |

Optional environment overrides: `MAESTRO_HOME`, `MAESTRO_NODE_BIN`, `MAESTRO_NODE_MODULES`, `MAESTRO_PLAYWRIGHT_BROWSERS`, `MAESTRO_CHROMIUM_PATH`.

## Documentation

| Doc | Contents |
|---|---|
| [docs/audit/current-state.md](docs/audit/current-state.md) | Verified baseline: what executes vs. what merely describes |
| [docs/integration/upstream-inventory.md](docs/integration/upstream-inventory.md) | All 16 upstreams: pinned commits, licenses, what was taken |
| [docs/integration/integration-decisions.md](docs/integration/integration-decisions.md) | Per-project decision (port / adapt / native / methodology) + acceptance criteria |
| [docs/architecture/unified-capability-architecture.md](docs/architecture/unified-capability-architecture.md) | Registry → executor contract, composition model |
| [docs/architecture/shared-context-and-persistence.md](docs/architecture/shared-context-and-persistence.md) | Brain layout, persistence model, provenance discipline |
| [docs/installation-and-runtime.md](docs/installation-and-runtime.md) | Runtime requirements, env overrides, upgrade path |
| [docs/testing/integration-matrix.md](docs/testing/integration-matrix.md) | Capability-level + cross-capability verification matrix |

## Verification (evidence, not claims)

```bash
cargo build --release
python3 tests/test_maestro_rs.py        # phase-2 parity battery (85 checks vs. the original)
python3 tests/test_maestro_rs_phase2.py
python3 tests/test_maestro_rs_phase3.py
bash drive/drive.sh                    # b01–b11 batch drivers over a fresh brain
```

Latest recorded runs: 85/85 parity checks passed; `capability_selfcheck` 17/17 PASS; browser verification exercised live against a running local site. Evidence ledgers are written to `.maestro/evidence/selfcheck-<ts>.jsonl`.

## How the 16 upstreams were integrated (summary)

- **Ported**: Graphify (graph brain), gstack (crew), Craft Anything (craft loop), REA (repository analysis), Cloudflare Security Audit (checklist semantics → native scanner).
- **Adapted behind our interface**: Scrapling (reliable-fetch mission via allowlisted `curl`), Context7 (client of the public REST API), Playwright MCP (native bridge driving the local Playwright runtime — their TypeScript server is deliberately not vendored).
- **Methodology integration**: Superpowers (skills as executable workflow state machines), Taste Skill, Hallmark, Impeccable, Ponytail.
- **Native, zero content copied**: Build Your Own X and Karpathy Skills (both upstream repos carry no license — only independently authored knowledge).

Full decisions and acceptance criteria: [docs/integration/integration-decisions.md](docs/integration/integration-decisions.md) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Design principles (from the Master Instructions)

1. Not a pipeline — a network. Tools enter and re-enter whenever their capabilities are useful.
2. Evidence over assumptions. «Unknown» is never «pass».
3. Context flows between tools; findings influence subsequent recommendations.
4. One product, one MCP server — capabilities execute inside; no upstream MCP to install.
5. Honest status: externals report `unavailable` with diagnostics; nothing fakes success.

## License

MIT. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for per-upstream attribution and license terms.
