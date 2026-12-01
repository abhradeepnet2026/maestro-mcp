# Maestro MCP

**The Master Software Development Instructions, executable.**

Maestro is a [Model Context Protocol](https://modelcontextprotocol.io) server that acts as a **development methodology and orchestration layer** — inspired by [obra/superpowers](https://github.com/obra/superpowers), but designed around a complete master instruction set covering research, understanding, design, implementation, security, review and verification.

It does **not** replace your tools. It decides *what should happen next, which capability should be used, why, and how findings influence the next step* — and it never hard-codes a rigid pipeline.

```
Research ↔ Understand ↔ Clarify ↔ Plan ↔ Design ↔ Build ↔ Test ↔ Audit ↔ Review ↔ Refine
                ↳ continuous loop:  Study → Build → Check → Refine  ↲
```

## What it does

- **Understands the task** — classifies intent (bugfix, greenfield feature, refactor, design overhaul, security hardening, migration, …) with confidence and runner-ups.
- **Selects & coordinates capabilities** — scores all 16 capabilities from the Master Instructions (Build Your Own X, Karpathy Skills, REA, Scrapling, Taste, Understand Anything, Graphify, Context7, Ponytail, Superpowers, gstack, Hallmark, Impeccable, Craft Anything, Playwright, Cloudflare Security Audit) against the *current* problem, phase and context. Every score is explainable: signal match, phase fit, intent fit, complementarity, history, novelty.
- **Applies disciplined workflows** — the 11 Superpowers skills (brainstorming, writing-plans, TDD, systematic-debugging, subagent-driven-development, executing-plans, git worktrees, requesting/receiving code review, verification-before-completion, finishing-a-development-branch) with their iron laws intact.
- **Maintains shared context** — findings, decisions, questions, blockers and evidence flow between steps; later steps inherit earlier evidence.
- **Gates completion on evidence** — the Master Quality Gate (9 categories, 23 items) treats «no evidence» as **unknown**, never **pass**, and the evidence report states «not verified» explicitly.

## Requirements

- [Bun](https://bun.sh) ≥ 1.1 (zero-build TypeScript runtime), **or** Node.js ≥ 18 with the prebuilt bundle (`dist/index.js`).

## Install

### Claude Code

```bash
claude mcp add maestro -- bun /absolute/path/to/mcp-server/src/index.ts
```

### Claude Desktop

Edit `claude_desktop_config.json` (Settings → Developer → Edit Config):

```json
{
  "mcpServers": {
    "maestro": {
      "command": "bun",
      "args": ["/absolute/path/to/mcp-server/src/index.ts"]
    }
  }
}
```

With Node instead of Bun (uses the prebuilt bundle):

```json
{
  "mcpServers": {
    "maestro": {
      "command": "node",
      "args": ["/absolute/path/to/mcp-server/dist/index.js"]
    }
  }
}
```

(Rebuild the bundle with `bun run build` after any change.)

### Cursor

`.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "maestro": {
      "command": "bun",
      "args": ["/absolute/path/to/mcp-server/src/index.ts"]
    }
  }
}
```

### Any MCP client (stdio)

Run `bun src/index.ts` and connect over stdio. Optional HTTP mode:

```bash
bun src/index.ts --http            # 127.0.0.1:3100/mcp (stateless streamable HTTP)
bun src/index.ts --http 0.0.0.0:3100
```

## Tools (12)

| Tool | What it does |
|---|---|
| `orchestrate_task` | Full orchestration plan: intent, workflow, scored capabilities, skills, first actions, acceptance criteria, risks, open questions |
| `get_next_action` | Adaptive «what happens next & why» given phase, findings, questions, blockers |
| `select_capabilities` | Scored, explainable capability selection for a specific problem |
| `query_capability` | Capability deep-dive: when, how, complements, guard rails |
| `apply_superpowers_skill` | A skill's disciplined workflow + iron laws, adapted to the situation |
| `craft_loop` | Run/advance the central Study → Build → Check → Refine loop |
| `record_finding` | Persist findings/decisions/questions/blockers/risks; reports domain influence |
| `issue_loop` | Issue → Investigate → Fix → Retest → Refine structure for any issue |
| `run_quality_gate` | 9-category, 22-item evidence gate with closing actions |
| `evidence_report` | The honest completion report: verified / not-verified / limitations |
| `get_context` | Session context digest (re-orientation after compaction) |
| `suggest_acceptance_criteria` | Full acceptance criteria checklist for a feature |

## Resources (5) & Prompts (3)

Resources: `maestro://capabilities`, `maestro://methodology`, `maestro://superpowers`, `maestro://phases`, `maestro://quality-gate`.

Prompts: `maestro:kickoff` (task kickoff), `maestro:debug` (disciplined debugging), `maestro:completion-review` (honest completion review).

## Example session

```
User:     Fix the checkout crash on mobile Safari when applying a discount code

→ orchestrate_task
  Intent: bugfix (94%) · workflow: understand → build → test → refine → complete
  Capabilities: Understand Anything 92, Superpowers 88, Playwright 74 …
  Skills: systematic-debugging, test-driven-development, verification-before-completion
  First action: "Map the codebase before touching it" …

→ (agent investigates, then) record_finding  kind=finding
  "Discount code path calls applyPromo() before the keyboard dismiss event
   finishes on iOS; state read is stale. Source: understand-anything trace."

→ get_next_action
  "Implement with TDD — first a failing test that reproduces the race …"

→ run_quality_gate
  ✅ 16 pass · ❓ 6 unknown (no security audit evidence, no a11y check …)
  Missing actions listed per item …

→ evidence_report
  Implemented … Verified … Not verified: security audit …
```

## Architecture

```
mcp-server/
├── src/
│   ├── engine/        ← shared orchestration engine (pure TS, zero deps)
│   │   ├── capabilities.ts   16-capability registry (signals, affinities, complements)
│   │   ├── superpowers.ts    11 discipline skills (workflows, iron laws)
│   │   ├── phases.ts         11-phase network + intent workflows
│   │   ├── decision.ts       intent classification + explainable scoring + next actions
│   │   ├── quality-gate.ts   9-category evidence gate
│   │   ├── craft-loop.ts     Study → Build → Check → Refine
│   │   ├── issue-loop.ts     Issue → Investigate → Fix → Retest
│   │   ├── context.ts        shared session context
│   │   ├── methodology.ts    decision priorities, complementarity, final questions
│   │   └── manifest.ts       tool/resource/prompt metadata
│   ├── tools.ts        12 MCP tools
│   ├── resources.ts    5 MCP resources
│   ├── prompts.ts      3 MCP prompts
│   ├── server.ts       server factory
│   ├── http.ts         optional stateless streamable HTTP transport
│   └── index.ts        entry (stdio default, --http optional)
└── smoke.sh            stdio wire-protocol smoke test
```

The **same engine** powers the Mission Control dashboard (the Next.js app in the parent repository) — the dashboard's API routes import `mcp-server/src/engine` directly, so what you see in the browser is exactly what MCP clients get.

## Verify it works

```bash
cd mcp-server
./smoke.sh        # stdio wire-protocol test: handshake, tools/list, real tool calls
bun run typecheck
```

## Design principles (from the Master Instructions)

1. Not a pipeline — a network. Tools enter and re-enter whenever their capabilities are useful.
2. Evidence over assumptions. «Unknown» is never «pass».
3. Context flows between tools. Findings influence subsequent recommendations.
4. Discipline where it counts — skills applied exactly when their triggers fire, iron laws intact.
5. Minimum unnecessary complexity, not minimum code.

## License

MIT
