/**
 * Maestro MCP — prompts.
 *
 * Ready-made task kickoffs that combine the engine's planning output with
 * the discipline instructions, so users get full orchestration in one shot.
 */
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { SessionContext, buildIssueLoop, buildPlan, evaluateGate } from './engine/index';

export function registerPrompts(server: McpServer, getSession: () => SessionContext): void {
  server.registerPrompt(
    'kickoff',
    {
      title: 'Task Kickoff',
      description: 'Start a task under full Maestro orchestration: plan first, evidence throughout, verification before completion.',
      argsSchema: { task: z.string().describe('The task to kick off') },
    },
    ({ task }) => {
      const plan = buildPlan({ task });
      return {
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: [
                `I want to complete this task under Maestro orchestration:`,
                '',
                `«${task}»`,
                '',
                `Detected intent: ${plan.intentLabel} (${Math.round(plan.confidence * 100)}% confidence, ${plan.complexity} scope).`,
                '',
                `Execute this task with the following discipline:`,
                `1. Follow the recommended workflow: ${plan.workflow.map((s) => s.phase).join(' → ')}, skipping optional phases whose entry signals are absent.`,
                `2. Before each significant step, use the \`select_capabilities\` / \`get_next_action\` tools to pick the right capability and record why.`,
                `3. Record every finding, decision and open question with \`record_finding\` so context flows between steps.`,
                `4. Apply the Superpowers skills exactly where their triggers fire (${plan.skills.map((s) => s.skill.id).join(', ') || 'as they trigger'}).`,
                `5. Verify against these acceptance criteria before claiming completion:`,
                ...plan.acceptanceCriteria.map((c) => `   - ${c}`),
                `6. Run \`run_quality_gate\` and produce an \`evidence_report\` — anything not verified must be stated as «not verified».`,
                '',
                `Begin with the first action: ${plan.firstActions[0]?.action ?? 'research'}.`,
              ].join('\n'),
            },
          },
        ],
      };
    }
  );

  server.registerPrompt(
    'debug',
    {
      title: 'Debug Session',
      description: 'Begin a disciplined debugging session: root cause before any fix, TDD for the fix, verification before the claim.',
      argsSchema: { issue: z.string().describe('The issue: expected vs actual, reproduction steps') },
    },
    ({ issue }) => {
      const loop = buildIssueLoop(issue);
      return {
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: [
                `Debug this issue with full discipline:`,
                '',
                `«${issue}»`,
                '',
                `Iron law: ${loop.ironLaw}`,
                '',
                `Work the loop:`,
                ...loop.steps.map((s) => `${s.title}: ${s.detail}`),
                '',
                `Use \`record_finding\` for every piece of evidence you gather, and do not propose a fix until the root cause is identified and recorded. The fix starts with a failing test. Completion claims require fresh verification evidence.`,
              ].join('\n'),
            },
          },
        ],
      };
    }
  );

  server.registerPrompt(
    'completion-review',
    {
      title: 'Completion Review',
      description: 'Review claimed-complete work honestly: fresh evidence for every claim, quality gate, explicit limitations.',
      argsSchema: { summary: z.string().describe('Summary of the work claimed complete') },
    },
    ({ summary }) => {
      const session = getSession();
      const gate = evaluateGate(session.evidence);
      return {
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: [
                `Review this claimed-complete work honestly:`,
                '',
                `«${summary}»`,
                '',
                `Current gate status: ${gate.overall} (${gate.passCount} pass / ${gate.failCount} fail / ${gate.unknownCount} unknown).`,
                '',
                `For each claim: identify the command that proves it, run it fresh, read the output, and compare against the claim.`,
                `Then run the Master Quality Gate (\`run_quality_gate\`) and generate an \`evidence_report\`.`,
                `Anything without fresh evidence must be reported as «not verified» — never as done.`,
                `Red flags to reject: "should", "probably", "seems to", "tests passed earlier".`,
              ].join('\n'),
            },
          },
        ],
      };
    }
  );
}
