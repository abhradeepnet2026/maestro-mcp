/**
 * Maestro Engine — Phases, intent classification templates and workflow model.
 *
 * The phase network is NOT a rigid pipeline (Master Instructions §23):
 *   Research ↔ Understand ↔ Clarify ↔ Plan ↔ Design ↔ Build ↔ Test ↔ Audit ↔ Review ↔ Refine
 * Tools may enter or re-enter any phase whenever their capabilities are useful.
 */
import type { Intent, Phase, PhaseDef, WorkflowStep } from './types';

export const PHASES: PhaseDef[] = [
  {
    id: 'research',
    label: 'Research',
    goal: 'Gather external knowledge, references and product evidence.',
    entrySignal: 'A question exists that the codebase alone cannot answer.',
    exitSignal: 'The decision-relevant facts are recorded as findings.',
    capabilities: ['build-your-own-x', 'rea', 'scrapling', 'taste', 'context7', 'karpathy'],
    craftPhase: 'study',
  },
  {
    id: 'understand',
    label: 'Understand',
    goal: 'Build an evidence-based model of the codebase and its structure.',
    entrySignal: 'Existing code will be touched, fixed, or extended.',
    exitSignal: 'You can explain how the relevant system works today, with citations.',
    capabilities: ['understand-anything', 'graphify', 'context7', 'build-your-own-x'],
    craftPhase: 'study',
  },
  {
    id: 'clarify',
    label: 'Clarify',
    goal: 'Remove ambiguity before building: requirements, goals, non-goals, approaches.',
    entrySignal: 'Requirements are ambiguous OR multiple plausible approaches exist.',
    exitSignal: 'A design doc is approved — the hard gate.',
    capabilities: ['superpowers', 'rea', 'karpathy', 'taste'],
    craftPhase: 'study',
  },
  {
    id: 'plan',
    label: 'Plan',
    goal: 'Write an executable implementation plan with right-sized, testable tasks.',
    entrySignal: 'The what and why are settled; the how needs structure.',
    exitSignal: 'Plan reviewed and execution mode chosen (subagent vs inline).',
    capabilities: ['superpowers', 'gstack', 'understand-anything', 'ponytail', 'karpathy'],
    craftPhase: 'build',
  },
  {
    id: 'design',
    label: 'Design',
    goal: 'Establish the visual and interaction direction with references and rationale.',
    entrySignal: 'The task changes anything a user sees or feels.',
    exitSignal: 'Direction, tokens and states are decided and recorded.',
    capabilities: ['taste', 'hallmark', 'rea', 'impeccable'],
    craftPhase: 'build',
  },
  {
    id: 'build',
    label: 'Build',
    goal: 'Implement in disciplined, verified increments (RED → GREEN → REFACTOR).',
    entrySignal: 'A plan (or approved small change) is ready to execute.',
    exitSignal: 'Implementation complete against the plan, suite green.',
    capabilities: ['superpowers', 'gstack', 'context7', 'understand-anything', 'ponytail', 'impeccable'],
    craftPhase: 'build',
  },
  {
    id: 'test',
    label: 'Test',
    goal: 'Verify real behavior — unit, integration and real-browser journeys.',
    entrySignal: 'Behavior exists that must be proven, not inferred.',
    exitSignal: 'Evidence recorded: commands run, output read, journeys pass.',
    capabilities: ['playwright', 'superpowers', 'impeccable'],
    craftPhase: 'check',
  },
  {
    id: 'audit',
    label: 'Audit',
    goal: 'Security and risk analysis of the change surface.',
    entrySignal: 'Anything is exposed: endpoints, auth, input, data, headers.',
    exitSignal: 'Findings classified, fixes verified, evidence recorded.',
    capabilities: ['cloudflare-security-audit', 'understand-anything', 'context7', 'playwright'],
    craftPhase: 'check',
  },
  {
    id: 'review',
    label: 'Review',
    goal: 'Independent review of the change and its quality.',
    entrySignal: 'The change is coherent and green; it deserves a second lens.',
    exitSignal: 'Findings addressed or rebutted with reasons.',
    capabilities: ['superpowers', 'ponytail', 'understand-anything', 'hallmark'],
    craftPhase: 'check',
  },
  {
    id: 'refine',
    label: 'Refine',
    goal: 'Fix what checks found, with the right capability for each issue — then check again.',
    entrySignal: 'Checks or reviews surfaced issues.',
    exitSignal: 'Acceptance criteria verified; no known unaddressed issues.',
    capabilities: ['craft-anything', 'impeccable', 'hallmark', 'superpowers'],
    craftPhase: 'refine',
  },
  {
    id: 'complete',
    label: 'Complete',
    goal: 'Evidence-based completion and branch finishing.',
    entrySignal: 'All acceptance criteria have evidence.',
    exitSignal: 'Completion report issued; integration decision made by the human.',
    capabilities: ['superpowers', 'playwright'],
    craftPhase: null,
  },
];

export const PHASE_MAP: Record<Phase, PhaseDef> = PHASES.reduce((acc, p) => {
  acc[p.id] = p;
  return acc;
}, {} as Record<Phase, PhaseDef>);

export const PHASE_ORDER: Phase[] = PHASES.map((p) => p.id);

export const INTENT_LABELS: Record<Intent, string> = {
  'greenfield-feature': 'Greenfield feature',
  bugfix: 'Bug fix',
  refactor: 'Refactor',
  investigation: 'Investigation',
  'design-overhaul': 'Design overhaul',
  'security-hardening': 'Security hardening',
  'review-verification': 'Review & verification',
  performance: 'Performance',
  migration: 'Migration / upgrade',
  documentation: 'Documentation',
};

/** Intent detection patterns. Multi-word phrases score heavier than single words. */
export const INTENT_SIGNALS: Record<Intent, string[]> = {
  'greenfield-feature': [
    'build', 'create', 'add', 'implement', 'new feature', 'new app', 'new page',
    'from scratch', 'develop', 'make a', 'set up', 'scaffold', 'launch',
  ],
  bugfix: [
    'bug', 'fix', 'broken', 'fails', 'failing', 'error', 'crash', 'crashes',
    'regression', 'not working', 'unexpected', 'reproduce', 'wrong result',
    'defect', 'exception', 'throws', 'issue when', 'doesn\u2019t work', 'does not work',
  ],
  refactor: [
    'refactor', 'clean up', 'restructure', 'simplify', 'tech debt', 'rewrite',
    'decouple', 'extract', 'tidy', 'improve the code', 'reorganize',
  ],
  investigation: [
    'investigate', 'understand', 'why does', 'analyze', 'analyse', 'research',
    'explore', 'figure out', 'how does', 'what happens', 'look into', 'explain',
    'audit the code', 'map the',
  ],
  'design-overhaul': [
    'redesign', 'ui', 'ux', 'design', 'visual', 'layout', 'polish', 'look and feel',
    'typography', 'brand', 'theme', 'styling', 'interface', 'mockup', 'make it beautiful',
  ],
  'security-hardening': [
    'security', 'vulnerability', 'secure', 'auth', 'authentication', 'authorization',
    'injection', 'xss', 'csrf', 'sanitize', 'rate limit', 'encrypt', 'harden', 'exploit',
  ],
  'review-verification': [
    'review', 'verify', 'verification', 'audit', 'quality gate', 'validate',
    'check the work', 'is it done', 'evidence', 'sign off',
  ],
  performance: [
    'performance', 'slow', 'latency', 'optimize', 'optimise', 'speed up', 'memory',
    'bundle size', 'load time', 'throughput', 'faster', 'profiling', 'efficient',
  ],
  migration: [
    'migrate', 'migration', 'upgrade', 'port to', 'version bump', 'breaking change',
    'move to', 'switch to', 'framework upgrade', 'update the dependency',
  ],
  documentation: [
    'document', 'documentation', 'docs', 'readme', 'write a guide', 'explain in writing',
    'user guide', 'onboarding doc',
  ],
};

/* ------------------------------------------------------------------ */
/* Per-phase workflow step templates                                   */
/* ------------------------------------------------------------------ */

interface PhaseStepTemplate {
  goal: string;
  rationale: string;
  primaryCapabilities: WorkflowStep['primaryCapabilities'];
  skills: WorkflowStep['skills'];
}

const PHASE_TEMPLATES: Record<Phase, PhaseStepTemplate> = {
  research: {
    goal: 'Gather external knowledge: internals (BYOX), product references (REA), web evidence (Scrapling), design direction (Taste), verified docs (Context7).',
    rationale: 'Decisions made on assumptions are the most expensive kind. Research converts unknowns into recorded findings.',
    primaryCapabilities: ['build-your-own-x', 'rea', 'scrapling', 'taste', 'context7'],
    skills: [],
  },
  understand: {
    goal: 'Map the relevant code: architecture, data flow, dependencies, blast radius. Understand it first.',
    rationale: 'Significant changes to code you have not understood are gambles. Understanding Anything + Graphify turn the codebase into evidence.',
    primaryCapabilities: ['understand-anything', 'graphify', 'context7'],
    skills: [],
  },
  clarify: {
    goal: 'Brainstorm: echo the request, surface findings, ask the questions whose answers change the build, lay out 2-3 approaches.',
    rationale: 'Ambiguity resolved by guessing becomes rework. The brainstorming hard gate: nothing gets built before the design doc is approved.',
    primaryCapabilities: ['superpowers', 'rea', 'karpathy', 'taste'],
    skills: ['brainstorming'],
  },
  plan: {
    goal: 'Write an implementation plan with right-sized tasks, exact files, interfaces and test cycles per task.',
    rationale: 'The plan already did the thinking — execution becomes verification, not improvisation. Include a Ponytail complexity pass.',
    primaryCapabilities: ['superpowers', 'gstack', 'ponytail', 'understand-anything'],
    skills: ['writing-plans'],
  },
  design: {
    goal: 'Set the visual direction: references, type scale, spacing rhythm, colour roles, motion vocabulary, state designs.',
    rationale: 'Taste gives direction, Hallmark guards distinctiveness, REA grounds journeys in real products — before pixels get built.',
    primaryCapabilities: ['taste', 'hallmark', 'rea', 'impeccable'],
    skills: [],
  },
  build: {
    goal: 'Implement in verified increments: RED (watch it fail) → GREEN (whole suite) → REFACTOR.',
    rationale: 'TDD is the discipline engine of implementation; gstack parallelizes independent tasks; Context7 answers API questions with facts.',
    primaryCapabilities: ['superpowers', 'gstack', 'context7', 'ponytail', 'impeccable'],
    skills: ['test-driven-development'],
  },
  test: {
    goal: 'Prove real behavior: run suites, read output, drive the actual app through its journeys in a real browser.',
    rationale: 'Code inspection, static analysis and agent claims are never sufficient. Playwright tests what users will actually experience.',
    primaryCapabilities: ['playwright', 'superpowers', 'impeccable'],
    skills: ['verification-before-completion'],
  },
  audit: {
    goal: 'Security sweep of the change surface: auth, input validation, API exposure, secrets, headers, CORS, rate limits, abuse scenarios.',
    rationale: 'Security findings feed back into the loop and fixes are re-verified — "the error disappeared" is not verification.',
    primaryCapabilities: ['cloudflare-security-audit', 'understand-anything', 'context7'],
    skills: [],
  },
  review: {
    goal: 'Independent review: dispatch a reviewer with the diff (BASE..HEAD), classification Critical/Important/Minor; process findings honestly.',
    rationale: 'Fresh eyes catch what context blindness hides. Receiving review is a technical evaluation — verify before implementing, push back with reasons.',
    primaryCapabilities: ['superpowers', 'ponytail', 'understand-anything', 'hallmark'],
    skills: ['requesting-code-review', 'receiving-code-review'],
  },
  refine: {
    goal: 'Fix what checks found — each issue with the capability that owns it — then check again. Repeat as necessary.',
    rationale: 'The Craft Anything loop: refine is not "polish later", it is closing each discovered issue with the right specialist and re-verifying.',
    primaryCapabilities: ['craft-anything', 'impeccable', 'hallmark'],
    skills: ['systematic-debugging'],
  },
  complete: {
    goal: 'Verify before completion: fresh evidence for every claim, then decide integration (merge / PR / keep).',
    rationale: 'Completion is a claim about reality. It requires fresh verification evidence and an explicit report of limitations.',
    primaryCapabilities: ['superpowers', 'playwright'],
    skills: ['verification-before-completion', 'finishing-a-development-branch'],
  },
};

/* Intent → ordered phase path. Optional phases are skipped when their entry signal is absent. */
export const INTENT_WORKFLOWS: Record<Intent, { phase: Phase; optional?: boolean }[]> = {
  'greenfield-feature': [
    { phase: 'research' },
    { phase: 'understand', optional: true },
    { phase: 'clarify' },
    { phase: 'plan' },
    { phase: 'design' },
    { phase: 'build' },
    { phase: 'test' },
    { phase: 'audit', optional: true },
    { phase: 'review' },
    { phase: 'refine' },
    { phase: 'complete' },
  ],
  bugfix: [
    { phase: 'understand' },
    { phase: 'research', optional: true },
    { phase: 'clarify', optional: true },
    { phase: 'plan', optional: true },
    { phase: 'build' },
    { phase: 'test' },
    { phase: 'audit', optional: true },
    { phase: 'review', optional: true },
    { phase: 'refine' },
    { phase: 'complete' },
  ],
  refactor: [
    { phase: 'understand' },
    { phase: 'clarify', optional: true },
    { phase: 'plan' },
    { phase: 'build' },
    { phase: 'test' },
    { phase: 'review' },
    { phase: 'refine' },
    { phase: 'complete' },
  ],
  investigation: [
    { phase: 'research' },
    { phase: 'understand' },
    { phase: 'clarify', optional: true },
    { phase: 'complete' },
  ],
  'design-overhaul': [
    { phase: 'research' },
    { phase: 'understand', optional: true },
    { phase: 'clarify' },
    { phase: 'design' },
    { phase: 'plan' },
    { phase: 'build' },
    { phase: 'test' },
    { phase: 'review' },
    { phase: 'refine' },
    { phase: 'complete' },
  ],
  'security-hardening': [
    { phase: 'understand' },
    { phase: 'research', optional: true },
    { phase: 'clarify', optional: true },
    { phase: 'plan' },
    { phase: 'build' },
    { phase: 'test' },
    { phase: 'audit' },
    { phase: 'review' },
    { phase: 'refine' },
    { phase: 'complete' },
  ],
  'review-verification': [
    { phase: 'understand' },
    { phase: 'research', optional: true },
    { phase: 'test' },
    { phase: 'audit' },
    { phase: 'review' },
    { phase: 'refine' },
    { phase: 'complete' },
  ],
  performance: [
    { phase: 'understand' },
    { phase: 'research' },
    { phase: 'clarify', optional: true },
    { phase: 'plan' },
    { phase: 'build' },
    { phase: 'test' },
    { phase: 'review' },
    { phase: 'refine' },
    { phase: 'complete' },
  ],
  migration: [
    { phase: 'research' },
    { phase: 'understand' },
    { phase: 'plan' },
    { phase: 'build' },
    { phase: 'test' },
    { phase: 'audit', optional: true },
    { phase: 'review' },
    { phase: 'refine' },
    { phase: 'complete' },
  ],
  documentation: [
    { phase: 'understand' },
    { phase: 'research' },
    { phase: 'clarify', optional: true },
    { phase: 'build' },
    { phase: 'review' },
    { phase: 'complete' },
  ],
};

/** Intent-specific overrides layered onto the generic phase templates. */
const INTENT_STEP_OVERRIDES: Partial<Record<Intent, Partial<Record<Phase, Partial<PhaseStepTemplate>>>>> = {
  bugfix: {
    understand: {
      goal: 'Root-cause investigation: read the error completely, reproduce, check recent changes, instrument boundaries, trace bad values to their source.',
      rationale: 'Symptom fixes are failure. Systematic debugging finds the root cause before any fix is attempted.',
      skills: ['systematic-debugging'],
    },
    build: {
      goal: 'Fix with TDD: first a failing test that reproduces the bug, then the single fix, then the whole suite.',
      rationale: 'A bug fix without a reproducing test is an opinion. RED proves you caught the bug; GREEN proves you fixed it.',
    },
  },
  refactor: {
    build: {
      goal: 'Refactor in small safe steps: tests stay green at every step; behavior unchanged, structure improved.',
      rationale: 'Refactoring without a green suite is rewriting. Small steps keep every failure unambiguous.',
      primaryCapabilities: ['superpowers', 'understand-anything', 'graphify', 'ponytail'],
    },
  },
  investigation: {
    complete: {
      goal: 'Deliver the findings report: answers, evidence, open questions and recommended next steps.',
      rationale: 'The deliverable of investigation is understanding — recorded so the next person starts from evidence.',
      primaryCapabilities: ['understand-anything', 'graphify'],
    },
  },
  'design-overhaul': {
    research: {
      goal: 'Design research: Taste references, REA product journeys, Hallmark anti-patterns to avoid.',
      rationale: 'Direction before decoration: grounded references prevent both generic output and blind copying.',
      primaryCapabilities: ['taste', 'rea', 'hallmark'],
    },
    test: {
      goal: 'Verify in a real browser: journeys, states, responsive behavior AND visual intent (Hallmark regression check).',
      rationale: 'Design changes break in browsers, not in editors. Playwright proves the experience; Hallmark keeps it distinctive.',
      primaryCapabilities: ['playwright', 'hallmark', 'impeccable'],
    },
  },
  'security-hardening': {
    audit: {
      goal: 'Full Cloudflare Security Audit sweep; classify findings by severity; feed them back into the build loop.',
      rationale: 'Security work is verified by adversarial re-testing, not by the absence of the original symptom.',
    },
  },
  'review-verification': {
    test: {
      goal: 'Re-run the full verification: suites fresh, browser journeys driven, output read and compared to claims.',
      rationale: 'Verification is fresh evidence — "passed earlier" is a memory, not a fact.',
      primaryCapabilities: ['playwright', 'superpowers'],
      skills: ['verification-before-completion'],
    },
  },
  performance: {
    research: {
      goal: 'Understand the mechanism before optimizing: how the slow layer actually works (BYOX) + verified docs (Context7).',
      rationale: 'Premature optimization is guesswork with extra steps. Understand the mechanism, measure, then optimize.',
      primaryCapabilities: ['build-your-own-x', 'context7', 'karpathy'],
    },
    test: {
      goal: 'Measure: establish a baseline before the change, compare after. Numbers or it did not happen.',
      rationale: 'Performance claims require before/after measurements from the real environment.',
    },
  },
  migration: {
    research: {
      goal: 'Migration intelligence: current vs target behavior (Context7, BYOX), breaking changes, compat matrices.',
      rationale: 'Migrations fail on undocumented behavior differences. Research converts them into a checklist.',
      primaryCapabilities: ['context7', 'build-your-own-x'],
    },
    test: {
      goal: 'Regression-focused testing: existing functionality is the contract; prove it still holds.',
      rationale: 'The primary risk of migration is regression. Test what exists, not just what is new.',
    },
  },
};

export function buildWorkflow(intent: Intent): WorkflowStep[] {
  const path = INTENT_WORKFLOWS[intent];
  const overrides = INTENT_STEP_OVERRIDES[intent] ?? {};
  return path.map(({ phase, optional }) => {
    const template = PHASE_TEMPLATES[phase];
    const override = overrides[phase] ?? {};
    return {
      phase,
      optional,
      goal: override.goal ?? template.goal,
      rationale: override.rationale ?? template.rationale,
      primaryCapabilities: override.primaryCapabilities ?? template.primaryCapabilities,
      skills: override.skills ?? template.skills,
    };
  });
}

export function nextPhaseInWorkflow(current: Phase, workflow: WorkflowStep[]): Phase {
  const idx = workflow.findIndex((s) => s.phase === current);
  if (idx === -1 || idx === workflow.length - 1) return 'complete';
  return workflow[idx + 1].phase;
}
