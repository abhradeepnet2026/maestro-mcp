# THIRD-PARTY NOTICES

maestro-rs is an independent Rust implementation. **No upstream source code
is embedded or copied.** The following upstream projects informed behavior,
methodology, and mission; their licenses are respected as follows. Each is
pinned at the commit inspected during the integration (see
docs/integration/upstream-inventory.md for the full analysis).

## Incorporated (ported / adapted / methodology-derived)

| Project | License | Use in maestro-rs |
|---|---|---|
| Graphify — github.com/Graphify-Labs/graphify @ d249de3 | Apache-2.0 | Data-model and algorithm port (graph brain) — independently written Rust; no source copied. Apache-2.0 requires notice preservation for copied source; none was copied. |
| gstack — github.com/garrytan/gstack @ 58d4ae6 | MIT | Crew/attention model port. MIT notice: Copyright (c) 2026 Garry Tan. |
| Craft Anything — github.com/storytold/craft-anything @ 5eb87e3 | Apache-2.0 / MIT | Study→Build→Check→Refine loop semantics port. |
| Superpowers — github.com/obra/superpowers @ 22f0b46 | MIT | Workflow discipline re-expressed as original Rust state machines. MIT notice: Copyright (c) 2025 Jesse Vincent. |
| REA — github.com/morluto/rea @ 6ac8769 | MIT | Repository-analysis mission; native Rust scanner. |
| Scrapling — github.com/D4Vinci/Scrapling @ 10d3996 | BSD-3-Clause | Fetch/reliability mission via allowlisted curl; no Python code used. BSD-3 notice: Copyright (c) 2024, Karim shoair. |
| Understand Anything — github.com/labolado/understand-anything @ c41449b | MIT | Architecture-summary mission; native Rust analysis. |
| Context7 — github.com/upstash/context7 @ 51ccead | MIT (service) | Adapted client of the public context7.com REST API. MIT notice: Copyright (c) 2021 Upstash, Inc. |
| Playwright MCP — github.com/microsoft/playwright-mcp @ 5acc195 | Apache-2.0 | Browser-verification mission via native bridge to the separately-installed Playwright runtime (which carries its own Apache-2.0 + Chromium licenses). |
| Cloudflare Security Audit — github.com/cloudflare/security-audit-skill @ c1c8a8c | MIT | Checklist semantics ported to a native scanner. MIT notice: Copyright (c) 2025-2026 Cloudflare, Inc. |
| Taste Skill — github.com/Leonxlnx/taste-skill @ 952435f | MIT | Design-checklist methodology. |
| Hallmark — github.com/Nutlope/hallmark @ 04977e1 | MIT | Design-quality items folded into the design review. |
| Impeccable — github.com/pbakaus/impeccable @ be9e260 | Apache-2.0 | Polish checklist + browser-verification wiring. |
| Ponytail — github.com/JCAO98/PonyTaill_AgentSkill @ fb2a45d | MIT | Minimal-stack discipline. |

## Consulted, nothing embedded

| Project | License situation | Use |
|---|---|---|
| Build Your Own X — github.com/codecrafters-io/build-your-own-x @ 94e4be4 | **No LICENSE file** — repository carries no redistribution terms | Zero content copied. maestro-rs ships an independently authored build-pattern knowledge base (parser, interpreter, database, git, web server, text editor). |
| Karpathy Skills — github.com/forrestchang/andrej-karpathy-skills @ 2c60614 | **No LICENSE file** | Zero content copied. Simplicity rules are independently written. |
| maestro-mcp — github.com/abhradeepnet2026/maestro-mcp @ 7b464e5 | **No LICENSE file** | The original orchestration server whose methodology maestro-rs reconstructs behaviorally (phase-2 parity drivers); no source copied. |

## Notices for bundled third-party components used at runtime

- **Playwright / playwright-core** (Apache-2.0) and **Chromium** (BSD-style
  licenses) are used via the workspace's `node_modules` + `ms-playwright`
  installations; they are driven, not redistributed inside maestro-rs.
- **serde / serde_json** (MIT/Apache-2.0) — compiled into the binary.

This file is the provenance record required by the integration plan
(Section 14). Update it whenever a new upstream project is incorporated.
