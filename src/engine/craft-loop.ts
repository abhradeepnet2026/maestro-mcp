/**
 * Maestro Engine — The Craft Anything loop (Master Instructions §14).
 *
 *   Study → Build → Check → Refine (→ Study|Check …)
 *
 * The loop coordinates every other capability. It does NOT prevent individual
 * tools from being used independently, and it can be entered at any phase.
 */
import type { CraftPhase, CraftPhaseDef, SessionState } from './types';

export const CRAFT_PHASES: CraftPhaseDef[] = [
  {
    id: 'study',
    label: 'Study',
    goal: 'Investigate whatever is necessary — with whichever tools answer the actual questions.',
    capabilityIds: [
      'build-your-own-x',
      'karpathy',
      'rea',
      'scrapling',
      'taste',
      'understand-anything',
      'graphify',
      'context7',
      'superpowers',
      'hallmark',
    ],
    checklist: [
      'What must be understood before anything is built?',
      'Which sources give trustworthy answers (docs, reference products, the code itself)?',
      'Are requirements ambiguous enough to need brainstorming?',
      'Every answer recorded as a finding, with its source?',
    ],
    exitCriteria: 'Understanding is sufficient to act: the design is approved or the fix path is known.',
    guidance:
      'Pick the 2-4 capabilities whose domain matches the open questions — not the whole bundle. BYOX explains mechanisms, REA/Scrapling gather product/web evidence, Taste collects design references, Understand Anything + Graphify map the code, Context7 verifies API facts, brainstorming resolves ambiguity.',
  },
  {
    id: 'build',
    label: 'Build',
    goal: 'Implement using the established understanding and decisions.',
    capabilityIds: [
      'superpowers',
      'gstack',
      'context7',
      'understand-anything',
      'ponytail',
      'impeccable',
      'karpathy',
    ],
    checklist: [
      'Is there a plan (or an approved small change) — or does one need writing first?',
      'Is every behavior change going through RED → GREEN → REFACTOR?',
      'Are independent tasks parallelized via subagents with clear briefs?',
      'Is a Ponytail complexity pass applied to what gets added?',
    ],
    exitCriteria: 'Implementation complete against the plan, suite green, no known gaps.',
    guidance:
      'Superpowers planning/TDD provide discipline; gstack provides specialized execution; Context7 answers API questions with facts; Understand Anything grounds changes in the codebase; Ponytail keeps complexity honest; Impeccable builds the frontend right the first time.',
  },
  {
    id: 'check',
    label: 'Check',
    goal: 'Evaluate functionality, UX, UI, responsiveness, performance, accessibility, security, code quality, edge cases and regression risk.',
    capabilityIds: [
      'playwright',
      'superpowers',
      'hallmark',
      'impeccable',
      'cloudflare-security-audit',
      'understand-anything',
      'graphify',
    ],
    checklist: [
      'Full test suite run fresh, output read, failures counted?',
      'Core user journeys driven in a real browser?',
      'Security sweep over the change surface?',
      'Independent review dispatched with the diff?',
      'Hallmark: is the interface distinctive, not generic?',
      'Impeccable: states, feedback, responsive, a11y verified?',
    ],
    exitCriteria: 'All checks produced evidence; no known unaddressed issue.',
    guidance:
      'Run the checks that the change makes relevant — a backend fix needs different checks than a UI overhaul. Record every result as evidence (claim + status + detail); unknowns stay unknown, they do not become passes.',
  },
  {
    id: 'refine',
    label: 'Refine',
    goal: 'Use whichever tool is appropriate to investigate and fix each identified issue — then check again.',
    capabilityIds: [
      'craft-anything',
      'superpowers',
      'impeccable',
      'hallmark',
      'ponytail',
      'understand-anything',
      'context7',
      'taste',
    ],
    checklist: [
      'Each issue routed to the capability that owns it?',
      'Behavior issues debugged systematically (root cause, not symptom)?',
      'After fixes: re-check performed and recorded?',
      'New issues discovered by fixes fed back into the loop?',
    ],
    exitCriteria: 'Acceptance criteria verified; the loop can exit — or re-enter check if new issues appeared.',
    guidance:
      'Refine is a router, not a phase: UX issues → Impeccable; generic design → Hallmark + Taste; behavior bugs → systematic debugging; complexity → Ponytail; confusion about code → Understand Anything. Every fix re-enters check.',
  },
];

export const CRAFT_PHASE_MAP: Record<CraftPhase, CraftPhaseDef> = CRAFT_PHASES.reduce(
  (acc, p) => {
    acc[p.id] = p;
    return acc;
  },
  {} as Record<CraftPhase, CraftPhaseDef>
);

export function craftGuidance(phase: CraftPhase, state?: SessionState): CraftPhaseDef & { next: CraftPhase } {
  const def = CRAFT_PHASE_MAP[phase];
  const next: CraftPhase = phase === 'study' ? 'build' : phase === 'build' ? 'check' : phase === 'check' ? 'refine' : 'check';
  if (state && state.entries.length > 0) {
    const openIssues = state.entries.filter((e) => e.kind === 'blocker' || e.kind === 'question').length;
    return {
      ...def,
      next,
      guidance:
        openIssues > 0
          ? `${def.guidance} Note: ${openIssues} open item(s) in shared context — resolving them belongs to this phase.`
          : def.guidance,
    };
  }
  return { ...def, next };
}

export function advanceCraft(phase: CraftPhase, loopClosed = false): CraftPhase {
  if (phase === 'refine' && loopClosed) return 'check'; // loop exit handled by caller via acceptance criteria
  if (phase === 'study') return 'build';
  if (phase === 'build') return 'check';
  if (phase === 'check') return 'refine';
  return 'check';
}
