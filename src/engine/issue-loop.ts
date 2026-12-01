/**
 * Maestro Engine — Issue → Investigate → Fix → Retest loop (Master Instructions §19).
 */
import { scoreCapabilities } from './decision';
import type { CapabilityId, IssueLoop, IssueLoopStep } from './types';

export function buildIssueLoop(issue: string, context?: string): IssueLoop {
  const problemText = [issue, context ?? ''].join(' ');
  const recs = scoreCapabilities({ task: problemText, phase: 'understand', intent: 'bugfix' });
  const topCaps = recs.filter((r) => r.score > 0).slice(0, 3).map((r) => r.capability.id);
  const investigateCaps = Array.from(
    new Set<CapabilityId>(['understand-anything', 'graphify', 'context7', ...topCaps])
  );

  const steps: IssueLoopStep[] = [
    {
      id: 'identify',
      title: '1 · Identify',
      detail:
        'Describe the problem precisely: expected behavior, actual behavior, exact reproduction steps, and the scope of impact. A problem clearly stated is half investigated.',
      capabilityIds: [],
      skillIds: [],
    },
    {
      id: 'investigate',
      title: '2 · Investigate',
      detail:
        'Select whichever tools provide useful information — multiple in parallel if needed: Understand Anything to trace the failure path, Graphify for structural causes, Context7 for documented behavior, BYOX for internal mechanics. For difficult bugs prefer systematic root-cause investigation: read errors completely, reproduce, check recent changes, instrument boundaries, trace bad values backward.',
      capabilityIds: investigateCaps,
      skillIds: ['systematic-debugging'],
    },
    {
      id: 'decide',
      title: '3 · Decide',
      detail:
        'Use the gathered evidence to determine the correct solution. One written hypothesis at a time; test the smallest change; a failed hypothesis produces a NEW hypothesis — never a stacked fix.',
      capabilityIds: ['karpathy', 'ponytail'],
      skillIds: ['systematic-debugging'],
    },
    {
      id: 'fix',
      title: '4 · Fix',
      detail:
        'Implement the appropriate solution with TDD: write the failing test that reproduces the issue (RED), implement the single fix (no "while I\u2019m here" changes), watch the test pass (GREEN), refactor if needed.',
      capabilityIds: ['superpowers', 'ponytail'],
      skillIds: ['test-driven-development'],
    },
    {
      id: 'retest',
      title: '5 · Retest',
      detail:
        'Verify the result: the reproducing test now passes, the full suite is green, and the real application behaves correctly (Playwright for user-facing fixes). «The error disappeared» is NOT sufficient evidence the root cause was fixed.',
      capabilityIds: ['playwright', 'superpowers'],
      skillIds: ['verification-before-completion'],
    },
    {
      id: 'refine',
      title: '6 · Refine',
      detail:
        'If the result creates another issue, continue the loop — back to Identify with the new problem. Never blindly patch; never treat symptom disappearance as root-cause resolution.',
      capabilityIds: ['craft-anything', 'understand-anything'],
      skillIds: ['systematic-debugging'],
    },
  ];

  return {
    issue,
    ironLaw:
      'NO FIXES WITHOUT ROOT CAUSE INVESTIGATION FIRST — and no completion claim without fresh verification evidence.',
    steps,
  };
}
