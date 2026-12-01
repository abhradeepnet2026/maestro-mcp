/**
 * Maestro Engine — MCP server manifest.
 *
 * Plain-data description of every tool, resource and prompt the MCP server
 * exposes. Shared by the dashboard (Tools Reference + Install sections) and
 * by the MCP tools layer itself — one source of truth, two consumers.
 */

export const SERVER = {
  name: 'maestro',
  displayName: 'Maestro',
  version: '1.0.0',
  description:
    'The Master Software Development Instructions as an executable orchestration layer. Maestro analyzes the task at hand, selects and coordinates the right capabilities, applies disciplined workflows (brainstorming, planning, TDD, systematic debugging, review, verification), maintains shared context between steps, and gates completion on evidence — without hard-coding a rigid pipeline.',
  tagline: 'Development methodology & orchestration for MCP clients.',
};

export interface ToolInputDoc {
  name: string;
  type: 'string' | 'enum' | 'boolean';
  required: boolean;
  description: string;
  enumValues?: string[];
}

export interface ToolDoc {
  id: string;
  title: string;
  description: string;
  useWhen: string;
  inputs: ToolInputDoc[];
}

export const TOOLS: ToolDoc[] = [
  {
    id: 'orchestrate_task',
    title: 'Orchestrate Task',
    description:
      'Analyze a development task and produce the full orchestration plan: intent classification with confidence, recommended workflow with rationale, scored capability recommendations, relevant Superpowers skills, first actions, acceptance criteria, risks and open questions.',
    useWhen: 'Taking on any non-trivial task — call this first.',
    inputs: [
      { name: 'task', type: 'string', required: true, description: 'The task to orchestrate, in the user\u2019s words.' },
      { name: 'projectContext', type: 'string', required: false, description: 'Optional context about the project, stack or constraints.' },
      { name: 'constraints', type: 'string', required: false, description: 'Optional hard constraints (deadline, budget, tech locks).' },
    ],
  },
  {
    id: 'get_next_action',
    title: 'Get Next Action',
    description:
      'Given the current state (phase, task, open questions, findings, blockers), decide what should happen next, which capability should be used, why, and how findings should influence the step. Adaptive — never a fixed pipeline.',
    useWhen: 'Between steps, or whenever the path forward is unclear.',
    inputs: [
      { name: 'task', type: 'string', required: true, description: 'The current task.' },
      { name: 'phase', type: 'enum', required: false, description: 'Current phase.', enumValues: ['research', 'understand', 'clarify', 'plan', 'design', 'build', 'test', 'audit', 'review', 'refine', 'complete'] },
      { name: 'findings', type: 'string', required: false, description: 'Key findings so far, one per line.' },
      { name: 'openQuestions', type: 'string', required: false, description: 'Open questions, one per line.' },
      { name: 'blockers', type: 'string', required: false, description: 'Current blockers, one per line.' },
    ],
  },
  {
    id: 'select_capabilities',
    title: 'Select Capabilities',
    description:
      'Score every capability in the registry against the current problem, phase and context. Returns ranked recommendations with explainable factors (signal match, phase fit, complementarity, history, novelty).',
    useWhen: 'Deciding which tools to engage for a specific problem.',
    inputs: [
      { name: 'problem', type: 'string', required: true, description: 'The problem or decision to solve.' },
      { name: 'phase', type: 'enum', required: false, description: 'Current development phase.', enumValues: ['research', 'understand', 'clarify', 'plan', 'design', 'build', 'test', 'audit', 'review', 'refine', 'complete'] },
      { name: 'activeCapabilities', type: 'string', required: false, description: 'Comma-separated capability ids already in play (complements get boosted).' },
    ],
  },
  {
    id: 'query_capability',
    title: 'Query Capability',
    description:
      'Full details for one capability: what it does, when to use it, how to engage it, what it complements, its signals and its guard rail.',
    useWhen: 'Before engaging a capability, or to understand the registry.',
    inputs: [
      { name: 'capability', type: 'string', required: true, description: 'Capability id (e.g. "understand-anything") or name.' },
    ],
  },
  {
    id: 'apply_superpowers_skill',
    title: 'Apply Superpowers Skill',
    description:
      'Get the disciplined workflow for a Superpowers skill (brainstorming, writing-plans, TDD, systematic-debugging, …), adapted to the current situation — including the skill\u2019s iron laws and handoffs.',
    useWhen: 'A skill\u2019s trigger fires (ambiguous feature → brainstorming; unexpected failure → systematic-debugging; about to claim done → verification-before-completion …).',
    inputs: [
      { name: 'skill', type: 'string', required: true, description: 'Skill id (e.g. "test-driven-development") or name.' },
      { name: 'situation', type: 'string', required: false, description: 'The current situation, to adapt the guidance.' },
    ],
  },
  {
    id: 'craft_loop',
    title: 'Craft Loop',
    description:
      'Run the central Study → Build → Check → Refine loop. Begin with a task, get the phase guidance (goal, capabilities, checklist, exit criteria), and advance as each phase completes. Individual tools remain usable independently.',
    useWhen: 'Any task more than a trivial change — the continuous development loop.',
    inputs: [
      { name: 'action', type: 'enum', required: true, description: 'Loop operation.', enumValues: ['begin', 'advance', 'status'] },
      { name: 'task', type: 'string', required: false, description: 'The task (required for begin).' },
      { name: 'note', type: 'string', required: false, description: 'Findings or outcome from the phase just completed.' },
    ],
  },
  {
    id: 'record_finding',
    title: 'Record Finding',
    description:
      'Record a finding, decision, question, blocker or risk into the shared session context. Returns how the entry influences the plan (which capabilities\u2019 domains it touches).',
    useWhen: 'After any investigation step, decision or discovery — keep context flowing.',
    inputs: [
      { name: 'kind', type: 'enum', required: true, description: 'Entry kind.', enumValues: ['finding', 'decision', 'question', 'blocker', 'risk'] },
      { name: 'content', type: 'string', required: true, description: 'The entry content.' },
      { name: 'capability', type: 'string', required: false, description: 'Capability that produced it, if any.' },
      { name: 'phase', type: 'enum', required: false, description: 'Phase it belongs to.', enumValues: ['research', 'understand', 'clarify', 'plan', 'design', 'build', 'test', 'audit', 'review', 'refine', 'complete'] },
    ],
  },
  {
    id: 'issue_loop',
    title: 'Issue Loop',
    description:
      'Structure a problem as Issue → Investigate → Fix → Retest → Refine: identification guidance, capability selection for investigation, TDD fix discipline and retest requirements. Root cause before any fix.',
    useWhen: 'Any issue is discovered — bug, regression, or unexpected behavior.',
    inputs: [
      { name: 'issue', type: 'string', required: true, description: 'The issue description: expected vs actual, reproduction steps.' },
      { name: 'context', type: 'string', required: false, description: 'Additional context (stack, recent changes, suspicion).' },
    ],
  },
  {
    id: 'run_quality_gate',
    title: 'Run Quality Gate',
    description:
      'Evaluate the Master Quality Gate (9 categories, 23 items) against recorded evidence. Absence of evidence is «unknown», never «pass». Returns verdicts plus the exact missing actions.',
    useWhen: 'Before declaring significant work complete.',
    inputs: [
      { name: 'claims', type: 'string', required: false, description: 'Claims to evaluate, one per line: "VERIFIED|UNVERIFIED|FAILED :: claim text". Uses session evidence when omitted.' },
    ],
  },
  {
    id: 'evidence_report',
    title: 'Evidence Report',
    description:
      'Generate the evidence-based completion report: Implemented, Verified, Test Results, Security, UX, Code Review, Known Limitations, Blockers. Anything not verified is stated as «Not verified» explicitly.',
    useWhen: 'At completion — the honest report, not the victory lap.',
    inputs: [
      { name: 'summary', type: 'string', required: false, description: 'One-paragraph work summary to seed the report.' },
    ],
  },
  {
    id: 'get_context',
    title: 'Get Context',
    description:
      'Digest of the shared session context: task, phase, craft loop position, recent findings, evidence ledger, capability usage, open questions and blockers.',
    useWhen: 'Re-orienting after a context switch, compaction, or handoff.',
    inputs: [],
  },
  {
    id: 'suggest_acceptance_criteria',
    title: 'Suggest Acceptance Criteria',
    description:
      'Generate the acceptance criteria checklist for a feature: happy path, invalid input, loading/error/empty states, responsive, accessibility, security, performance, UX, visual quality, regression protection — plus task-specific additions.',
    useWhen: 'Planning a feature, or before starting verification.',
    inputs: [
      { name: 'feature', type: 'string', required: true, description: 'The feature description.' },
      { name: 'intent', type: 'enum', required: false, description: 'Task intent, if known.', enumValues: ['greenfield-feature', 'bugfix', 'refactor', 'investigation', 'design-overhaul', 'security-hardening', 'review-verification', 'performance', 'migration', 'documentation'] },
    ],
  },
];

export const RESOURCES: { uri: string; name: string; description: string; mimeType: string }[] = [
  { uri: 'maestro://capabilities', name: 'Capability Registry', description: 'All 16 capabilities with signals, complements, affinities and guard rails.', mimeType: 'application/json' },
  { uri: 'maestro://methodology', name: 'Methodology', description: 'The Master Operating Principle, decision priorities, complementarity matrix and final questions.', mimeType: 'text/markdown' },
  { uri: 'maestro://superpowers', name: 'Superpowers Skills', description: 'All 11 discipline skills: triggers, workflows, iron laws, handoffs.', mimeType: 'application/json' },
  { uri: 'maestro://phases', name: 'Phase Model', description: 'The 11-phase network with goals, entry/exit signals and capability bundles.', mimeType: 'application/json' },
  { uri: 'maestro://quality-gate', name: 'Quality Gate', description: 'The 9-category Master Quality Gate with evidence requirements.', mimeType: 'application/json' },
];

export const PROMPTS: { id: string; title: string; description: string; args: { name: string; description: string; required: boolean }[] }[] = [
  {
    id: 'kickoff',
    title: 'Task Kickoff',
    description: 'Start a task under full Maestro orchestration: plan first, evidence throughout, verification before completion.',
    args: [{ name: 'task', description: 'The task to kick off.', required: true }],
  },
  {
    id: 'debug',
    title: 'Debug Session',
    description: 'Begin a disciplined debugging session: root cause before any fix, TDD for the fix, verification before the claim.',
    args: [{ name: 'issue', description: 'The issue: expected vs actual, reproduction steps.', required: true }],
  },
  {
    id: 'completion-review',
    title: 'Completion Review',
    description: 'Review claimed-complete work honestly: fresh evidence for every claim, quality gate, explicit limitations.',
    args: [{ name: 'summary', description: 'Summary of the work claimed complete.', required: true }],
  },
];

export const SERVER_STATS = {
  capabilities: 16,
  skills: 11,
  tools: TOOLS.length,
  resources: RESOURCES.length,
  prompts: PROMPTS.length,
  phases: 11,
  gateItems: 23,
};
