/**
 * Maestro MCP — tool registrations.
 *
 * Every tool wraps the shared engine (the exact same code the Mission Control
 * dashboard uses). Tools return rich markdown: MCP hosts render it, and the
 * host LLM gets structured, explainable guidance instead of opaque blobs.
 */
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  CAPABILITY_MAP,
  SessionContext,
  acceptanceCriteriaFor,
  advanceCraft,
  buildIssueLoop,
  buildPlan,
  craftGuidance,
  evaluateGate,
  gateMissingActions,
  nextActions,
  scoreCapabilities,
} from './engine/index';
import type {
  CapabilityId,
  EvidenceStatus,
  GateResult,
  Intent,
  NextAction,
  OrchestrationPlan,
  Phase,
} from './engine/types';

const PHASE_ENUM = z
  .enum(['research', 'understand', 'clarify', 'plan', 'design', 'build', 'test', 'audit', 'review', 'refine', 'complete'])
  .describe('Development phase');

const CAPABILITY_ID_ENUM = z
  .enum([
    'build-your-own-x', 'karpathy', 'rea', 'scrapling', 'taste', 'understand-anything',
    'graphify', 'context7', 'ponytail', 'superpowers', 'gstack', 'hallmark',
    'impeccable', 'craft-anything', 'playwright', 'cloudflare-security-audit',
  ])
  .describe('Capability id');

function names(ids: CapabilityId[]): string {
  return ids.map((id) => CAPABILITY_MAP[id]?.name ?? id).join(', ');
}

function text(md: string) {
  return { content: [{ type: 'text' as const, text: md }] };
}

function errorText(message: string) {
  return { content: [{ type: 'text' as const, text: `Error: ${message}` }], isError: true as const };
}

/* ------------------------------------------------------------------ */
/* Renderers                                                           */
/* ------------------------------------------------------------------ */

function renderPlan(plan: OrchestrationPlan): string {
  const lines: string[] = [];
  lines.push(`# Orchestration Plan — ${plan.intentLabel}`);
  lines.push('');
  lines.push(
    `**Intent confidence:** ${Math.round(plan.confidence * 100)}% · **Scope:** ${plan.complexity} · **Workflow:** ${plan.workflow
      .map((s) => s.phase + (s.optional ? '?' : ''))
      .join(' → ')}`
  );
  lines.push('');
  lines.push(plan.summary);
  lines.push('');

  if (plan.intentScores.length > 1) {
    lines.push(`**Runner-up intents:** ${plan.intentScores
      .slice(1)
      .map((s) => `${s.intent} (${s.score}%)`)
      .join(', ')}`);
    lines.push('');
  }

  lines.push('## Recommended workflow');
  plan.workflow.forEach((step, i) => {
    lines.push(
      `${i + 1}. **${step.phase}**${step.optional ? ' _(optional — skip if its entry signal is absent)_' : ''} — ${step.goal}`
    );
    lines.push(`   _Why:_ ${step.rationale}`);
    lines.push(`   _Capabilities:_ ${names(step.primaryCapabilities)}${step.skills.length ? ` · _Skills:_ ${step.skills.join(', ')}` : ''}`);
  });
  lines.push('');

  lines.push('## Capability recommendations');
  plan.capabilities.forEach((rec, i) => {
    lines.push(`${i + 1}. **${rec.capability.name}** — ${rec.score}/100 (${rec.role})`);
    for (const f of rec.factors) lines.push(`   - ${f.note}`);
    lines.push(`   - _How:_ ${rec.howToUse}`);
  });
  lines.push('');

  if (plan.skills.length > 0) {
    lines.push('## Superpowers skills to apply');
    for (const s of plan.skills) lines.push(`- **${s.skill.name}** — ${s.trigger}`);
    lines.push('');
  }

  lines.push('## First actions');
  plan.firstActions.forEach((a, i) => lines.push(`${i + 1}. **${a.action}** — ${a.detail}`));
  lines.push('');

  lines.push('## Acceptance criteria');
  plan.acceptanceCriteria.forEach((c) => lines.push(`- [ ] ${c}`));
  lines.push('');

  lines.push('## Risks');
  plan.risks.forEach((r) => lines.push(`- ⚠ ${r}`));
  lines.push('');

  lines.push('## Open questions');
  plan.openQuestions.forEach((q) => lines.push(`- ? ${q}`));
  lines.push('');
  lines.push(
    '---\n_Next: run the first action, then `record_finding` everything you learn — later steps inherit the evidence. Use `get_next_action` whenever the path forward is unclear._'
  );
  return lines.join('\n');
}

function renderNextActions(actions: NextAction[]): string {
  const lines: string[] = ['# What happens next', ''];
  actions.forEach((a, i) => {
    lines.push(`## ${i + 1}. ${a.action}  _(phase: ${a.phase})_`);
    lines.push(a.detail);
    lines.push(`**Why:** ${a.rationale}`);
    lines.push(`**Capabilities:** ${names(a.capabilityIds)}${a.skillIds.length ? ` · **Skills:** ${a.skillIds.join(', ')}` : ''}`);
    if (a.alternatives.length > 0) {
      lines.push(`**Alternatives:** ${a.alternatives.join(' · ')}`);
    }
    lines.push('');
  });
  lines.push('---\n_After this step: `record_finding` the outcome, then `get_next_action` again. Tools are reusable — re-enter any phase when evidence demands it._');
  return lines.join('\n');
}

function renderGate(result: GateResult): string {
  const icon = { pass: '✅ PASS', fail: '❌ FAIL', unknown: '❓ UNKNOWN' } as const;
  const lines: string[] = [`# Master Quality Gate — ${icon[result.overall]}`, ''];
  lines.push(`**Items:** ${result.passCount} pass · ${result.failCount} fail · ${result.unknownCount} unknown`);
  lines.push('');
  lines.push(result.summary);
  lines.push('');
  for (const cat of result.categories) {
    lines.push(`## ${cat.category.label} — ${icon[cat.verdict]}`);
    lines.push(`_${cat.category.principle}_`);
    for (const item of cat.items) {
      lines.push(`- ${icon[item.verdict]} ${item.item.question}`);
      lines.push(`  - ${item.note}`);
      if (item.missingAction && item.verdict !== 'pass') lines.push(`  - **To close:** ${item.missingAction}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

/* ------------------------------------------------------------------ */
/* Registration                                                        */
/* ------------------------------------------------------------------ */

export function registerTools(server: McpServer, getSession: () => SessionContext): void {
  /* 1 ─ orchestrate_task */
  server.registerTool(
    'orchestrate_task',
    {
      title: 'Orchestrate Task',
      description:
        'Analyze a development task and produce the full orchestration plan: intent (with confidence), recommended workflow with rationale, scored capability recommendations, Superpowers skills to apply, first actions, acceptance criteria, risks and open questions. Call this first when taking on a task.',
      inputSchema: {
        task: z.string().describe('The task to orchestrate, in the user\u2019s words'),
        projectContext: z.string().optional().describe('Context about the project, stack, constraints'),
        constraints: z.string().optional().describe('Hard constraints (deadline, budget, tech locks)'),
      },
    },
    async ({ task, projectContext, constraints }) => {
      try {
        const plan = buildPlan({ task, projectContext, constraints });
        const session = getSession();
        session.task = [task, projectContext ?? ''].filter(Boolean).join(' — ');
        session.intent = plan.intent;
        session.phase = plan.workflow[0]?.phase ?? 'research';
        session.workflow = plan.workflow;
        session.recordFinding('finding', `Plan created: ${plan.intentLabel}, ${plan.complexity} scope.`, undefined, 'research');
        return text(renderPlan(plan));
      } catch (e) {
        return errorText(String(e));
      }
    }
  );

  /* 2 ─ get_next_action */
  server.registerTool(
    'get_next_action',
    {
      title: 'Get Next Action',
      description:
        'Given the current state (task, phase, findings, open questions, blockers), decide what should happen next, which capability to use, why, and how findings influence the step. Adaptive — never a fixed pipeline. Uses the session context when inputs are omitted.',
      inputSchema: {
        task: z.string().optional().describe('Current task (defaults to session task)'),
        phase: PHASE_ENUM.optional(),
        findings: z.string().optional().describe('Findings so far, one per line'),
        openQuestions: z.string().optional().describe('Open questions, one per line'),
        blockers: z.string().optional().describe('Blockers, one per line'),
      },
    },
    async ({ task, phase, findings, openQuestions, blockers }) => {
      try {
        const session = getSession();
        const effectiveTask = task ?? session.task;
        if (!effectiveTask) return errorText('No task known — pass a task or run orchestrate_task first.');
        const workflow = session.workflow.length
          ? session.workflow
          : buildPlan({ task: effectiveTask }).workflow;
        const state = session.snapshot();
        state.task = effectiveTask;
        state.workflow = workflow;
        state.phase = phase ?? state.phase;
        // Merge one-shot inputs into a copy (do not mutate the session)
        if (findings) for (const f of findings.split('\n').filter(Boolean)) state.entries.push({ id: `f-${state.entries.length}`, kind: 'finding', content: f, phase: state.phase, timestamp: Date.now() });
        if (openQuestions) for (const q of openQuestions.split('\n').filter(Boolean)) state.entries.push({ id: `q-${state.entries.length}`, kind: 'question', content: q, phase: state.phase, timestamp: Date.now() });
        if (blockers) for (const b of blockers.split('\n').filter(Boolean)) state.entries.push({ id: `b-${state.entries.length}`, kind: 'blocker', content: b, phase: state.phase, timestamp: Date.now() });
        const actions = nextActions(state, 4);
        return text(renderNextActions(actions));
      } catch (e) {
        return errorText(String(e));
      }
    }
  );

  /* 3 ─ select_capabilities */
  server.registerTool(
    'select_capabilities',
    {
      title: 'Select Capabilities',
      description:
        'Score every capability against the current problem, phase and context. Ranked, explainable recommendations: signal match, phase fit, intent fit, complementarity, history and novelty factors. Use whenever deciding which tools to engage.',
      inputSchema: {
        problem: z.string().describe('The problem or decision at hand'),
        phase: PHASE_ENUM.optional(),
        activeCapabilities: z.string().optional().describe('Comma-separated capability ids already in play (their complements get boosted)'),
      },
    },
    async ({ problem, phase, activeCapabilities }) => {
      try {
        const session = getSession();
        const active = (activeCapabilities ?? '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean) as CapabilityId[];
        const recs = scoreCapabilities({
          task: problem,
          phase: phase ?? session.phase,
          intent: session.intent,
          activeCapabilityIds: active,
          entries: session.entries,
          history: session.history,
        });
        const relevant = recs.filter((r) => r.score > 0);
        if (relevant.length === 0) {
          return text(
            `# Capability selection\n\nNo strong signal matches for «${problem}».\n\nAll capabilities are reusable on demand — see maestro://capabilities for the registry, or use craft_loop to run the full Study → Build → Check → Refine loop.`
          );
        }
        const lines = ['# Capability selection', ''];
        relevant.slice(0, 8).forEach((rec, i) => {
          lines.push(`${i + 1}. **${rec.capability.name}** — ${rec.score}/100 (${rec.role})`);
          for (const f of rec.factors) lines.push(`   - ${f.note}`);
          lines.push(`   - _How:_ ${rec.howToUse}`);
        });
        lines.push('');
        lines.push(`_Guard rails:_ ${relevant.slice(0, 3).map((r) => `**${r.capability.name}**: ${r.capability.guardRail}`).join(' · ')}`);
        return text(lines.join('\n'));
      } catch (e) {
        return errorText(String(e));
      }
    }
  );

  /* 4 ─ query_capability */
  server.registerTool(
    'query_capability',
    {
      title: 'Query Capability',
      description: 'Full details for one capability: what it does, when to use it, how to engage it, complements, signals and its guard rail.',
      inputSchema: {
        capability: z.string().describe('Capability id (e.g. "understand-anything") or name (e.g. "Understand Anything")'),
      },
    },
    async ({ capability }) => {
      const key = capability.trim().toLowerCase();
      const cap = Object.values(CAPABILITY_MAP).find(
        (c) => c.id === key || c.name.toLowerCase() === key
      );
      if (!cap) return errorText(`Unknown capability «${capability}». See maestro://capabilities for the registry.`);
      const lines = [
        `# ${cap.name}`,
        '',
        `**${cap.tagline}** · category: ${cap.category}`,
        '',
        cap.description,
        '',
        '## When to use',
        ...cap.whenToUse.map((w) => `- ${w}`),
        '',
        '## How to engage',
        cap.usage,
        '',
        `## Complements: ${names(cap.complements)}`,
        cap.superpowersSkills.length ? `## Pairs with skills: ${cap.superpowersSkills.join(', ')}` : '',
        '',
        `## Guard rail`,
        `> ${cap.guardRail}`,
      ];
      return text(lines.filter(Boolean).join('\n'));
    }
  );

  /* 5 ─ apply_superpowers_skill */
  server.registerTool(
    'apply_superpowers_skill',
    {
      title: 'Apply Superpowers Skill',
      description:
        'Get the disciplined workflow for a Superpowers skill — brainstorming, writing-plans, test-driven-development, systematic-debugging, requesting-code-review, verification-before-completion and more — including iron laws and handoffs, adapted to the current situation.',
      inputSchema: {
        skill: z.string().describe('Skill id (e.g. "test-driven-development") or name'),
        situation: z.string().optional().describe('The current situation — the workflow is adapted to it'),
      },
    },
    async ({ skill, situation }) => {
      const { getSkill } = await import('./engine/superpowers');
      const key = skill.trim().toLowerCase().replace(/_/g, '-');
      const s = getSkill(key) ?? getSkill(skill.trim());
      if (!s) return errorText(`Unknown skill «${skill}». See maestro://superpowers for the catalog.`);
      const lines = [
        `# Skill: ${s.name}`,
        '',
        s.purpose,
        '',
      ];
      if (situation) {
        lines.push(`**Situation:** ${situation}`, '');
        lines.push('_Adapt each step below to this situation; the iron laws do not bend._', '');
      }
      lines.push('## Triggers', ...s.triggers.map((t) => `- ${t}`), '', '## Workflow');
      s.workflow.forEach((step, i) => lines.push(`${i + 1}. ${step}`));
      lines.push('', '## Iron laws', ...s.ironLaws.map((l) => `- **${l}**`));
      if (s.chains.length) lines.push('', `## Chains into: ${s.chains.join(', ')}`);
      lines.push('', `## Artifact: ${s.artifact}`);
      return text(lines.join('\n'));
    }
  );

  /* 6 ─ craft_loop */
  server.registerTool(
    'craft_loop',
    {
      title: 'Craft Loop',
      description:
        'Run the central Study → Build → Check → Refine loop: begin with a task, get phase guidance (goal, capability bundle, checklist, exit criteria), advance as each phase completes. Individual tools remain usable independently — the loop coordinates, it never blocks.',
      inputSchema: {
        action: z.enum(['begin', 'advance', 'status']).describe('Loop operation'),
        task: z.string().optional().describe('The task (required for begin)'),
        note: z.string().optional().describe('Findings or outcome from the phase just completed (for advance)'),
      },
    },
    async ({ action, task, note }) => {
      try {
        const session = getSession();
        if (action === 'begin') {
          if (!task) return errorText('begin requires a task.');
          const plan = buildPlan({ task });
          session.task = task;
          session.intent = plan.intent;
          session.phase = plan.workflow[0]?.phase ?? 'research';
          session.workflow = plan.workflow;
          session.craftPhase = 'study';
          const g = craftGuidance('study', session.snapshot());
          const lines = [
            '# Craft Loop — begin (Study)',
            '',
            `Intent detected: **${plan.intentLabel}** · workflow: ${plan.workflow.map((s) => s.phase).join(' → ')}`,
            '',
            `## Study — ${g.goal}`,
            '',
            g.guidance,
            '',
            '## Checklist',
            ...g.checklist.map((c) => `- [ ] ${c}`),
            '',
            `**Exit criteria:** ${g.exitCriteria}`,
            `**Capability bundle:** ${names(g.capabilityIds)}`,
            '',
            '---\n_When Study is done: `craft_loop` with action=advance and a note summarizing what you learned._',
          ];
          return text(lines.join('\n'));
        }
        if (action === 'advance') {
          if (note) session.recordFinding('finding', `[${session.craftPhase}] ${note}`);
          const prev = session.craftPhase;
          const next = advanceCraft(session.craftPhase);
          session.craftPhase = next;
          // Keep the phase model roughly in sync with the craft phase
          const craftToPhase: Record<string, Phase> = { study: 'research', build: 'build', check: 'test', refine: 'refine' };
          session.phase = craftToPhase[next] ?? session.phase;
          const g = craftGuidance(next, session.snapshot());
          const lines = [
            `# Craft Loop — ${prev} → ${next}`,
            '',
            `## ${g.label} — ${g.goal}`,
            '',
            g.guidance,
            '',
            '## Checklist',
            ...g.checklist.map((c) => `- [ ] ${c}`),
            '',
            `**Exit criteria:** ${g.exitCriteria}`,
            `**Capability bundle:** ${names(g.capabilityIds)}`,
            '',
            '---\n_Check produces evidence; refine routes each issue to the capability that owns it, then re-check. Exit the loop only when acceptance criteria are verified._',
          ];
          return text(lines.join('\n'));
        }
        // status
        if (!session.task) return text('# Craft Loop\n\nNo active loop. Use action=begin with a task.');
        const g = craftGuidance(session.craftPhase, session.snapshot());
        return text(
          [
            '# Craft Loop — status',
            '',
            `Task: ${session.task}`,
            `Current phase: **${g.label}** · next: **${g.next}**`,
            `Entries: ${session.entries.length} · Evidence: ${session.evidence.length} · Open questions: ${session.openQuestions.length} · Blockers: ${session.blockers.length}`,
            '',
            `## ${g.label} — ${g.goal}`,
            '',
            g.guidance,
            '',
            ...g.checklist.map((c) => `- [ ] ${c}`),
            '',
            `**Exit criteria:** ${g.exitCriteria}`,
          ].join('\n')
        );
      } catch (e) {
        return errorText(String(e));
      }
    }
  );

  /* 7 ─ record_finding */
  server.registerTool(
    'record_finding',
    {
      title: 'Record Finding',
      description:
        'Record a finding, decision, question, blocker or risk into the shared session context. Returns which capabilities\u2019 domains the entry touches — context flows between steps. Call after every investigation step, decision or discovery.',
      inputSchema: {
        kind: z.enum(['finding', 'decision', 'question', 'blocker', 'risk']),
        content: z.string().describe('The entry content — be specific, cite sources'),
        capability: CAPABILITY_ID_ENUM.optional().describe('Capability that produced it'),
        phase: PHASE_ENUM.optional(),
      },
    },
    async ({ kind, content, capability, phase }) => {
      const session = getSession();
      const { entry, influenced } = session.recordFinding(kind, content, capability, phase);
      const influencedNames = influenced.map((id) => CAPABILITY_MAP[id]?.name ?? id);
      const lines = [
        `**Recorded** (${kind}) — ${new Date(entry.timestamp).toISOString()}`,
        '',
        `> ${content}`,
        '',
        influencedNames.length
          ? `**This entry touches the domains of:** ${influencedNames.join(', ')} — their relevance scores will shift. Use \`select_capabilities\` to see the updated ranking.`
          : 'No direct capability-domain matches; recorded for context continuity.',
        '',
        `Session totals — entries: ${session.entries.length} · open questions: ${session.openQuestions.length} · blockers: ${session.blockers.length} · evidence: ${session.evidence.length}`,
      ];
      return text(lines.join('\n'));
    }
  );

  /* 8 ─ issue_loop */
  server.registerTool(
    'issue_loop',
    {
      title: 'Issue Loop',
      description:
        'Structure a problem as Issue → Investigate → Fix → Retest → Refine. Investigation capability selection, TDD fix discipline, retest requirements. Root cause before any fix — symptom patching is failure.',
      inputSchema: {
        issue: z.string().describe('The issue: expected vs actual, reproduction steps'),
        context: z.string().optional().describe('Additional context (stack, recent changes, suspicion)'),
      },
    },
    async ({ issue, context }) => {
      const loop = buildIssueLoop(issue, context);
      const lines = [
        `# Issue Loop`,
        '',
        `**Issue:** ${issue}`,
        '',
        `> ⚠ Iron law: ${loop.ironLaw}`,
        '',
      ];
      for (const step of loop.steps) {
        lines.push(`## ${step.title}`);
        lines.push(step.detail);
        if (step.capabilityIds.length) lines.push(`**Capabilities:** ${names(step.capabilityIds)}`);
        if (step.skillIds.length) lines.push(`**Skills:** ${step.skillIds.join(', ')}`);
        lines.push('');
      }
      lines.push('---\n_If the fix creates a new issue: open a new issue_loop for it. Never blindly patch; never accept symptom disappearance as root-cause proof._');
      return text(lines.join('\n'));
    }
  );

  /* 9 ─ run_quality_gate */
  server.registerTool(
    'run_quality_gate',
    {
      title: 'Run Quality Gate',
      description:
        'Evaluate the Master Quality Gate — 9 categories, 23 items — against recorded evidence. Absence of evidence is «unknown», never «pass». Returns per-item verdicts and the exact actions that close the gaps. Use before declaring significant work complete.',
      inputSchema: {
        claims: z
          .string()
          .optional()
          .describe('Claims to evaluate, one per line, format: "VERIFIED|UNVERIFIED|FAILED :: claim text". Uses session evidence when omitted.'),
      },
    },
    async ({ claims }) => {
      try {
        const session = getSession();
        let evidence = session.evidence;
        if (claims) {
          evidence = claims
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean)
            .map((line) => {
              const [status, ...rest] = line.split('::');
              const claim = rest.join('::').trim() || line;
              const st = status.trim().toUpperCase();
              const s: EvidenceStatus = st.startsWith('VERIFIED') ? 'verified' : st.startsWith('FAILED') ? 'failed' : 'unverified';
              return { id: `c-${Math.random().toString(36).slice(2, 8)}`, claim, status: s, timestamp: Date.now() };
            });
        }
        if (evidence.length === 0) {
          return text(
            renderGate(evaluateGate([])) +
              '\n\n> No evidence recorded yet. Use `record_finding` and evidence claims, or pass claims in the format `VERIFIED :: claim`.'
          );
        }
        const result = evaluateGate(evidence);
        const missing = gateMissingActions(result);
        let out = renderGate(result);
        if (missing.length > 0) {
          out += '\n## Fast path to close the gate\n' + missing.map((m) => `- ${m}`).join('\n');
        }
        return text(out);
      } catch (e) {
        return errorText(String(e));
      }
    }
  );

  /* 10 ─ evidence_report */
  server.registerTool(
    'evidence_report',
    {
      title: 'Evidence Report',
      description:
        'Generate the evidence-based completion report: Implemented, Verified, Test Results, Security, UX, Code Review, Known Limitations, Blockers. Anything without evidence is explicitly marked «Not verified». Use at completion — the honest report, not the victory lap.',
      inputSchema: {
        summary: z.string().optional().describe('One-paragraph work summary to seed the report'),
      },
    },
    async ({ summary }) => {
      const session = getSession();
      const verified = session.evidence.filter((e) => e.status === 'verified');
      const failed = session.evidence.filter((e) => e.status === 'failed');
      const unverified = session.evidence.filter((e) => e.status === 'unverified');
      const has = (kw: string[]) => verified.filter((e) => kw.some((k) => e.claim.toLowerCase().includes(k)));

      const lines = [
        '# Evidence-Based Completion Report',
        '',
        `**Task:** ${session.task || summary || '(not set)'}`,
        summary ? `\n${summary}` : '',
        '',
        '## Implemented',
        session.entries.filter((e) => e.kind === 'finding' || e.kind === 'decision').slice(-8).map((e) => `- ${e.content}`).join('\n') || '_Nothing recorded — list what was built._',
        '',
        '## Verified',
        verified.length ? verified.map((e) => `- ✅ ${e.claim}${e.detail ? ` — ${e.detail}` : ''}`).join('\n') : '_Nothing verified yet._',
        '',
        '## Test Results',
        has(['test', 'suite', 'green', 'browser', 'playwright']).length
          ? has(['test', 'suite', 'green', 'browser', 'playwright']).map((e) => `- ${e.claim} — ${e.detail ?? 'verified'}`).join('\n')
          : '_Not verified: no test-run evidence recorded._',
        '',
        '## Security',
        has(['security', 'auth', 'audit', 'cors', 'secret']).length
          ? has(['security', 'auth', 'audit', 'cors', 'secret']).map((e) => `- ${e.claim}`).join('\n')
          : '_Not verified: no security audit evidence recorded._',
        '',
        '## UX',
        has(['ux', 'journey', 'responsive', 'accessib', 'state', 'browser']).length
          ? has(['ux', 'journey', 'responsive', 'accessib', 'state', 'browser']).map((e) => `- ${e.claim}`).join('\n')
          : '_Not verified: no UX evidence recorded._',
        '',
        '## Code Review',
        has(['review', 'reviewer']).length
          ? has(['review', 'reviewer']).map((e) => `- ${e.claim}`).join('\n')
          : '_Not verified: no review evidence recorded._',
        '',
        '## Known Limitations',
        unverified.length ? unverified.map((e) => `- ⚠ Unverified claim: ${e.claim}`).join('\n') : '_None recorded — or not yet analyzed._',
        '',
        '## Blockers',
        session.blockers.length ? session.blockers.map((b) => `- 🛑 ${b.content}`).join('\n') : '_None._',
        '',
        failed.length ? `## ⚠ Failed evidence\n${failed.map((e) => `- ❌ ${e.claim}`).join('\n')}` : '',
        '',
        '---',
        '_Never claim success without evidence. If something has not been verified, state «not verified» explicitly._',
      ];
      return text(lines.filter((l) => l !== undefined).join('\n'));
    }
  );

  /* 11 ─ get_context */
  server.registerTool(
    'get_context',
    {
      title: 'Get Context',
      description:
        'Digest of the shared session context: task, phase, craft-loop position, recent findings, evidence ledger, capability usage, open questions and blockers. Use to re-orient after a context switch, compaction or handoff.',
      inputSchema: {},
    },
    async () => {
      const session = getSession();
      return text(session.digest());
    }
  );

  /* 12 ─ suggest_acceptance_criteria */
  server.registerTool(
    'suggest_acceptance_criteria',
    {
      title: 'Suggest Acceptance Criteria',
      description:
        'Generate the acceptance criteria checklist for a feature: happy path, invalid input, loading/error/empty states, responsive, accessibility, security, performance, UX, visual quality, regression protection — plus task-specific additions. A feature is complete only when the relevant criteria are verified.',
      inputSchema: {
        feature: z.string().describe('The feature description'),
        intent: z
          .enum(['greenfield-feature', 'bugfix', 'refactor', 'investigation', 'design-overhaul', 'security-hardening', 'review-verification', 'performance', 'migration', 'documentation'])
          .optional()
          .describe('Task intent if known'),
      },
    },
    async ({ feature, intent }) => {
      const session = getSession();
      const effectiveIntent = (intent ?? session.intent ?? 'greenfield-feature') as Intent;
      const criteria = acceptanceCriteriaFor(feature, effectiveIntent);
      return text(
        [
          `# Acceptance criteria — ${effectiveIntent}`,
          '',
          `**Feature:** ${feature}`,
          '',
          'A feature is complete only when the relevant criteria have been **verified** — not merely implemented.',
          '',
          ...criteria.map((c) => `- [ ] ${c}`),
          '',
          '---\n_Verify each criterion with evidence (`record_finding` + `run_quality_gate`), and mark anything untested as «not verified»._',
        ].join('\n')
      );
    }
  );
}
