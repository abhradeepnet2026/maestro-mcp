# Canonical Upstream Project Inventory

Verified 2026-03-11 by direct inspection of `/home/z/my-project/mcp-stack/*`
(remote URL via `git remote get-url origin`, commit via `rev-parse --short HEAD`,
license via the repo's own LICENSE file). This is the **authoritative** list.

Legend for approach: V = vendor source, P = port/algorithms, A = adapt behind
our interface, N = native implementation, M = methodology integration,
X = do not integrate.

| # | Project | Repo (pinned commit) | License | Approach | What Maestro takes |
|---|---|---|---|---|---|
| 1 | Graphify | github.com/Graphify-Labs/graphify @ d249de3 | Apache-2.0 | P | Knowledge-graph model as shared memory + communication substrate |
| 2 | gstack | github.com/garrytan/gstack @ 58d4ae6 | MIT | P | Subagent crew, role briefs, attention via shared substrate |
| 3 | Craft Anything | github.com/storytold/craft-anything @ 5eb87e3 | Apache-2.0 / MIT dual | P | Study→Build→Check→Refine loop with exit criteria |
| 4 | Superpowers | github.com/obra/superpowers @ 22f0b46 | MIT | M | 11 disciplined skills (brainstorm, plan, TDD, debug…) as executable workflow state machines |
| 5 | REA | github.com/morluto/rea @ 6ac8769 | MIT | P | Repository analysis: inventory, tech detection, entry points, risks |
| 6 | Scrapling | github.com/D4Vinci/Scrapling @ 10d3996 | BSD-3-Clause | A | Reliable web fetching + reference preservation (mission, not the Python stealth engine) |
| 7 | Understand Anything | github.com/labolado/understand-anything @ c41449b | MIT | P | Codebase understanding: symbol/import maps, module synthesis, architecture summary |
| 8 | Context7 | github.com/upstash/context7 @ 51ccead | MIT | A | Up-to-date library documentation lookup (public REST API behind our interface) |
| 9 | Build Your Own X | github.com/codecrafters-io/build-your-own-x @ 94e4be4 | **no LICENSE file** | N | Build-from-scratch pattern knowledge — independently written, zero content copied |
| 10 | Karpathy Skills | github.com/forrestchang/andrej-karpathy-skills @ 2c60614 | **no LICENSE file** | N | Simplicity-first engineering rules — independently distilled, zero content copied |
| 11 | Taste Skill | github.com/Leonxlnx/taste-skill @ 952435f | MIT | M | Design-taste checklist as executable design review |
| 12 | Hallmark | github.com/Nutlope/hallmark @ 04977e1 | MIT | M | Design quality bar items folded into the design review |
| 13 | Impeccable | github.com/pbakaus/impeccable @ be9e260 | Apache-2.0 | M | UI polish checklist + browser-verified visual QA loop |
| 14 | Playwright MCP | github.com/microsoft/playwright-mcp @ 5acc195 | Apache-2.0 | A | Browser automation mission: screenshots, console errors, journey checks (via local Playwright CLI, not the TS server) |
| 15 | Cloudflare Security Audit | github.com/cloudflare/security-audit-skill @ c1c8a8c | MIT | P | Security audit checklists → native secret/pattern scanner |
| 16 | Ponytail | github.com/JCAO98/PonyTaill_AgentSkill @ fb2a45d | MIT | M | Minimal-stack discipline → simplicity review checks |

Also present in the workspace but **not** capability projects:
- `maestro-mcp` (github.com/abhradeepnet2026/maestro-mcp @ 7b464e5, no LICENSE
  file) — the original orchestration server whose *methodology* maestro-rs
  reconstructs (behavioral parity, independently written Rust; no code copied).
- `craft-anything-projects/` — template projects belonging to Craft Anything.
- `ms-playwright/` (chromium-1255, ffmpeg-1013) + `node_modules` (playwright,
  playwright-core, playwright-mcp) — the local browser runtime the Playwright
  adaptation drives (see external requirements).
- `bin/` — self-healing launchers for the dev environment.

## Per-project notes (functionality, requirements, testing)

1. **Graphify** (TypeScript, Node) — problem: agents lose shared context.
   Useful: durable graph (nodes/edges), query, traversal, impact analysis,
   community detection. We ported the data model and algorithms to Rust
   (jsonl + index files). Not taken: their server, transports, JS deps.
   Test: graph tools round-trip + persistence across restart (already passing
   from phase 2).
2. **gstack** (TypeScript/Agent Skills) — problem: subagents work blind.
   Useful: role briefs, shared substrate messaging, attention. We ported the
   crew model; messages are graph nodes. Not taken: their CLI harness.
   Test: spawn/post/inbox/advance cycle produces briefs reflecting graph state.
3. **Craft Anything** (prompts/methodology) — useful: the 4-phase loop with
   explicit exit criteria and "check produces evidence" rule. Ported as a
   session state machine. Test: begin→advance cycle persists phase; exit
   criteria render per phase.
4. **Superpowers** (Markdown skills, MIT) — useful: disciplined workflows
   (brainstorming, writing plans, TDD, systematic debugging, code review…).
   Integration: 11 skills already embedded as data; new: executable workflow
   runner (`workflow_run`) that tracks steps, artifacts, and completion with
   evidence, so a skill is a run, not a paragraph. Test: run a workflow end to
   end; steps/artifact recorded; invalid step rejected.
5. **REA** (repo-analysis skill) — useful: structured repo inventory (languages
   by extension, frameworks by manifest detection, entry points, dependency
   lists, risk notes). Native Rust implementation walking the tree. Test: run
   on maestro-rs itself; expect Rust detection, cargo deps, entry points.
6. **Scrapling** (Python web-scraping lib, BSD-3) — useful: reliable fetching,
   reference preservation. The stealth/fetch engine is Python and cannot ship
   inside the Rust binary; we adapt the *mission*: `research_web` fetches a
   URL via the system `curl` (allowlisted scheme http/https, size + time
   limits, optional robots.txt respect) and stores title/snippet as a
   reference node with provenance. External req: network + `curl` binary.
   Test: fetch example.invalid → structured error; fetch a real URL → node
   recorded; robots disallow → refused (fixture-driven).
7. **Understand Anything** — useful: turning an indexed codebase into an
   architecture summary: module list, hub files (high in-degree), orphans,
   cycles, import graph stats. Built on the existing indexer worker. Test:
   run on maestro-rs; expect hub `tools.rs`/`engine.rs` and no false orphans.
8. **Context7** (MIT; also a hosted service) — useful: current library docs.
   `resolve_docs` queries `https://context7.com/api/v1/search` and
   `/api/v1/{id}` via curl with timeouts; degrades to a clear unavailable
   status offline. External req: network + curl. Test: offline → explicit
   status; online → structured doc snippet with provenance.
9. **Build Your Own X** (tutorial link collection, **no license**) — we copy
   nothing; instead we author an independent "build pattern" knowledge base
   (parser, interpreter, database, git, web server, text editor…) each with
   plan skeleton + acceptance criteria, exposed through the workflow/knowledge
   path. Test: query a pattern → plan skeleton renders.
10. **Karpathy Skills** (skills collection, **no license**) — independently
    distilled simplicity rules (fewest moving parts, delete > add, boring
    tech, small diffs) become the `review_simplicity` checks. No content
    copied. Test: oversized-function fixture raises a finding.
11. **Taste Skill** — checklist (spacing system, type scale, hierarchy,
    restraint) folded into `review_design`. Test: component fixture missing
    alt/responsive classes raises findings.
12. **Hallmark** — design-quality bar items (consistent tokens, states for all
    interactive elements, motion restraint) folded into the same review.
13. **Impeccable** — UI polish checklist + the verify-in-browser loop; the
    polish items join `review_design`; the loop is wired to `browser_check`.
14. **Playwright MCP** (Apache-2.0) — we do not vendor their TS server
    (license-compatible but runtime-heavy); we adapt the mission behind a
    native bridge: `browser_check` drives the locally installed Playwright
    CLI (already present: `node_modules/.bin/playwright` + chromium-1255) for
    screenshots, console-error collection, and text extraction, with
    timeouts and output limits. External req: node runtime + playwright
    package + chromium (present in this workspace; documented in
    installation-and-runtime.md).
15. **Cloudflare Security Audit** (MIT) — checklists for secrets, risky
    patterns, dependency risk. Native Rust scanner: secret patterns (AWS/GCP/
    GitHub/token shapes, private keys), risky calls (`eval`,
    `dangerouslySetInnerHTML`, shell with user input), `.env` committed,
    overbroad file perms on sensitive files. Test: fixture files with planted
    secrets raise findings; clean tree passes.
16. **Ponytail** (MIT) — minimal-stack discipline: dependency-count and
    "can this be deleted" checks in `review_simplicity`; also a rule in
    capability scoring (prefer fewer capabilities).

## License & provenance summary

- Copied/adapted code from others: none at baseline; the transformation also
  copies no upstream code (all integration is port/adapt/native/methodology).
- Embedded methodology content (spec/engine.json) was authored for maestro-rs
  in phase 2; two upstream repos carry no license (BYOX, Karpathy Skills), so
  zero content from them is embedded — only independently written knowledge.
- THIRD_PARTY_NOTICES.md records per-project attribution and license terms.
