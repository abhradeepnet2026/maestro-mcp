# Integration Decisions & Acceptance Criteria

Companion to `upstream-inventory.md`. For every upstream project: the decision
(how it is incorporated), the **specific behavior that will exist** afterwards,
and the acceptance criteria a reviewer can verify. Status vocabulary used by the
runtime registry: `implemented` / `partially_implemented` / `unavailable` /
`not_integrated` (surfaced by the `capability_status` tool — the registry must
never report `implemented` without a passing selfcheck entry).

## Decisions

| Project | Decision & reason | Post-integration behavior (concrete) |
|---|---|---|
| Graphify | **Port** (already done in phase 2). The algorithms, not the TS runtime. | `graph_*` tools: 9 operations over a persistent store; findings/messages/evidence are nodes; impact analysis + community detection available to orchestration. |
| gstack | **Port** (phase 2) + extend: workers become capability executors. | `agent_*` tools unchanged; new internal executor hooks let a spawned agent's domain checks run real capability code (security/design/simplicity scans) on demand. |
| Craft Anything | **Port** (phase 2). State machine, not prose. | `craft_loop` begin/advance/status; check phase can trigger real capability executions whose outputs land as evidence. |
| Superpowers | **Methodology integration → executable workflows.** A skill that only renders as text is not integration; the same content becomes a runnable state machine. | `workflow_run` tool: pick a workflow (brainstorm, write-plan, tdd, systematic-debug, code-review…), advance steps, record artifacts; completion requires evidence, else status stays `in_progress`. |
| REA | **Native implementation.** Walking a tree and detecting manifests is small, well-defined, and must not import a toolchain. | `analyze_repository` tool: language mix, frameworks/manifests (package.json, Cargo.toml, go.mod, pyproject…), entry points, dependency counts, risk notes; results recorded as findings + graph nodes. |
| Scrapling | **Adapt** the mission (reliable fetch + references), not the Python stealth engine. | `research_web` tool: http/https GET via allowlisted system `curl`, 10 s timeout, 512 KB cap, optional robots.txt respect; title + snippet + final URL stored as a `reference` node with provenance; structured error when offline. |
| Understand Anything | **Native implementation** on top of the existing indexer worker. | `understand_codebase` tool: module inventory, symbol/import counts, hub files (top in-degree), orphan files, cycle hints, and a written architecture summary recorded as a finding. |
| Context7 | **Adapt** behind our interface (their MIT server is a hosted service; we call the public REST API). | `resolve_docs` tool: search a library by name, fetch its doc snippet via context7.com REST (curl, 10 s timeout); provenance recorded; offline → explicit `unavailable`, not a fake success. |
| Build Your Own X | **Native knowledge** (repo has no LICENSE; nothing is copied). | Independent build-pattern knowledge base (parser, interpreter, database, git, web server, text editor, docker, http server…): each pattern renders a plan skeleton with phases + acceptance criteria through the knowledge/workflow path. |
| Karpathy Skills | **Native rules** (no LICENSE; nothing is copied). | Simplicity rules power `review_simplicity`: oversized functions/files, deep nesting, dependency bloat, dead-weight candidates → findings. |
| Taste Skill | **Methodology integration** into one executable review. | `review_design` checks: alt text, aria labels, responsive class coverage, semantic landmarks, token usage vs hardcoded colors, motion restraint — each miss is a finding with file/line. |
| Hallmark | **Methodology integration** (same review). | Same `review_design`: interactive elements need visible states; consistent spacing/padding; form controls need labels — folded into the checklist. |
| Impeccable | **Methodology integration** + loop wiring. | Polish items (footer placement, overflow, contrast-risk pairs) in `review_design`; the "verify in browser" step is wired to `browser_check` so UI quality ends browser-verified. |
| Playwright MCP | **Adapt** the mission via a native bridge. Vendoring their TS server would force a second runtime and defeat one-server. | `browser_check` tool: drives the local Playwright CLI (`node_modules/.bin/playwright`, chromium already downloaded): navigate, screenshot artifact path, console errors, page title/heading text; 60 s timeout; graceful `unavailable` when runtime missing. |
| Cloudflare Security Audit | **Port** the checklist semantics to a native scanner. | `security_scan` tool: secret patterns (AWS/GCP/GitHub/slack-token shapes, private keys), risky patterns (`eval`, `dangerouslySetInnerHTML`, shell-with-input), committed `.env`, sensitive files with loose perms; severities; findings land in the graph; secrets are masked in output. |
| Ponytail | **Methodology integration** + scoring rule. | `review_simplicity` includes dependency-count checks and "can this be deleted" flags; capability scoring gains a tiebreak preferring fewer capabilities. |

## Cross-cutting architecture decisions

1. **One registry, real handlers.** A new `capabilities.rs` defines
   `CapabilitySpec { id, group, upstream, status, external_requirements,
   inputs, outputs }` plus `execute(id, args) -> CapabilityOutcome`. The
   registry entry and the executable are the same object; the 16 spec ids map
   onto capability handlers (grouped, not 1:1 with tools).
2. **Task-oriented tools, not tool-per-upstream.** New tools:
   `capability_status`, `capability_selfcheck`, `workflow_run`,
   `analyze_repository`, `understand_codebase`, `research_web`, `resolve_docs`,
   `security_scan`, `review_design`, `review_simplicity`, `browser_check`
   (11 tools; total 38 — each maps to real operations).
3. **Structured outcomes everywhere.** Every capability execution returns
   `ok`, `status`, `summary`, `findings[]`, `artifacts[]`, `durationMs`, and
   records itself in the session ledger + graph (`capabilityRun` node with
   provenance). Failures return structured `unavailable` states with reasons —
   never silent success.
4. **External requirements are explicit**: network+curl (research_web,
   resolve_docs), node+playwright+chromium (browser_check). Everything else is
   in-binary. Missing externals degrade to `unavailable` with a diagnostic.
5. **Subprocess policy (least privilege):** allowlist of binaries (`curl`,
   `node`, the playwright CLI), fixed argument shapes, timeouts, output caps;
   no shell interpolation of user input.
6. **Provenance:** every imported idea records its upstream project id in the
   capability spec and in run nodes (`upstream` field), so findings stay
   traceable to their origin.

## Acceptance criteria (per project, testable)

- [ ] **capability_status** lists all 16 upstreams with a truthful status and
      external requirements; no `implemented` without evidence.
- [ ] **capability_selfcheck** runs every implemented capability against
      fixtures, records pass/fail + duration to `.maestro/evidence/`, and
      returns a summary; re-running is idempotent (new evidence file, no dupes).
- [ ] **workflow_run** (superpowers): a 3-step workflow advances, rejects
      invalid transitions, and refuses completion without artifact evidence.
- [ ] **analyze_repository** (REA): on maestro-rs itself → detects Rust,
      Cargo manifest, entry point `src/main.rs`, dep count = 2.
- [ ] **understand_codebase**: on maestro-rs → ≥1 hub file (engine.rs or
      tools.rs), zero false orphans among wired modules, summary finding recorded.
- [ ] **research_web** (scrapling): offline/hostile URL → structured error,
      no crash; valid fetch → `reference` node with URL + title + timestamp;
      robots-disallowed path (fixture) → refused when robots mode on.
- [ ] **resolve_docs** (context7): offline → `unavailable` with reason; online
      → doc snippet node with library id provenance.
- [ ] **security_scan** (cloudflare): fixture with planted AWS key + private
      key + `eval(` → 3+ findings with severities; clean tree → pass; secrets
      masked in all output (e.g. `AKIA…****`).
- [ ] **review_design** (taste+hallmark+impeccable): component fixture missing
      alt text + aria + responsive classes → findings with file/line.
- [ ] **review_simplicity** (karpathy+ponytail): oversized-function fixture →
      finding; dep-bloat fixture → finding.
- [ ] **browser_check** (playwright): with runtime present → screenshot
      artifact written + console errors returned; without runtime → explicit
      `unavailable` diagnostic.
- [ ] **Cross-capability:** a defect-style task run end-to-end composes
      understand → security → design/simplicity → evidence gate, with artifacts
      flowing through the graph (verified by `graph_query`).
- [ ] **Regression:** all 27 baseline tools still pass the phase-2 parity
      drivers (b01–b11 batches re-run after integration).
