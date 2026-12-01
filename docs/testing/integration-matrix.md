# Integration Test Matrix

Verification standard: a capability is complete only when its acceptance
criteria pass and the evidence is recorded. Evidence lives in
`.maestro/evidence/selfcheck-*.jsonl` (latest run: 17/17 PASS).

## Capability-level verification (via `capability_selfcheck`)

| Capability (upstream) | Tool | Case (representative input → expected) | Result |
|---|---|---|---|
| superpowers | workflow_run | full brainstorm cycle: start + 3 advances, each with artifact → completed with 3 artifacts | PASS |
| superpowers (negative) | workflow_run | advance without artifact → rejected | verified in executor (`requires_artifact` guard) |
| build-your-own-x | build_pattern | pattern=parser → plan skeleton with milestones/acceptance/pitfalls | PASS |
| rea | analyze_repository | fixture project → TypeScript detected, entry `src/main.tsx`, 2 dependencies, React/Next frameworks | PASS |
| understand-anything | understand_codebase | fixture → import edge resolved, hub `utils.ts (imported by 1)`, symbols counted | PASS |
| cloudflare-security-audit | security_scan | fixture with planted AWS docs example key + committed `.env` + `eval(` → ≥3 findings incl. high, secrets masked in output | PASS |
| taste / hallmark / impeccable | review_design | fixture UI → ≥2 non-info findings (missing alt, clickable div, unlabeled input, hardcoded color) | PASS ×3 |
| karpathy | review_simplicity | fixture with ~130-line function → oversized-function finding | PASS |
| ponytail | review_simplicity | fixture with 2-dep manifest → dependency load reported | PASS |
| scrapling | research_web | fetch https://example.com → HTTP 200, title captured, reference node | PASS |
| scrapling (refusal) | research_web | file:///etc/passwd → refused (least privilege) | PASS |
| scrapling (unavailable) | research_web | unreachable → structured error, no crash | covered by refusal/timeout paths |
| context7 | resolve_docs | library=react → resolved to `/reactjs/react.dev`, doc snippet with provenance | PASS |
| playwright | browser_check | about:blank → real Chromium navigation, screenshot artifact | PASS |
| playwright (real page) | browser_check | http://127.0.0.1:3000/ → title/h1/console errors/page text | PASS (verified live) |
| graphify | graph_add_node + graph_query | add+query roundtrip against the persistent store | PASS |
| gstack | agent_post + agent_inbox | broadcast posted by one sender, received by another | PASS |
| craft-anything | craft_loop | study guidance + checklist render; study→build advance | PASS |

## Cross-capability verification

- **Orchestration composes real executors** — `orchestrate_task` with a bugfix
  task composes understand_codebase → graph impact → systematic-debug workflow
  → browser_check (verified live this session); design/security intents map to
  their own bundles (`capabilities::compose`).
- **Findings flow through the brain** — every capability run lands as a
  `capabilityRun` node with full outcome JSON + upstream provenance, attached
  to the task node; references land as `reference` nodes; session usage
  history shifts later capability scoring (verified via `select_capabilities`
  behavior preserved from phase 2).
- **Evidence gate integration** — workflow completions add VERIFIED evidence
  claims consumed by `run_quality_gate` (phase-2 behavior, re-verified).

## Regression verification

- Phase-2 parity battery (`test_maestro_rs.py`): **ALL CHECKS PASSED** on a
  fresh `MAESTRO_HOME` (run this session against the integrated binary).
- Driver batches b01–b11 (`drive/drive.sh`): all pass on a fresh home; the
  only "errors" observed are the batches' own intentional negative tests
  (unknown role `designer`, unknown recipient `crew` — correctly rejected,
  identical to baseline behavior) and duplicate-name re-runs (state
  persistence, not a defect).
- Known baseline quirk (documented, unchanged): `graph_query kind=X limit=N`
  lists oldest-first, so on a long-lived brain the newest findings may fall
  outside small limits — use a larger limit or `graph_stats`. Not a
  regression; preserved for parity.

## Clean install / upgrade

- Clean install: fresh `MAESTRO_HOME` → `tools/list` = 39 tools;
  `capability_selfcheck` = 17/17 PASS (verified with `/tmp` homes this
  session).
- Upgrade: binary swap + `capability_selfcheck` re-run regenerates
  `capabilities.json` (the status of record).

## Honest limits

- `research_web` / `resolve_docs` depend on network + curl; offline runs
  report `unavailable` (by design).
- `browser_check` depends on node + playwright + Chromium (bundled in this
  workspace; `MAESTRO_*` envs point elsewhere).
- Scanners are pattern/heuristic-based (documented in tool descriptions);
  they are review aids, not proofs.
