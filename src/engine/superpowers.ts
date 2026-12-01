/**
 * Maestro Engine — Superpowers skill catalog.
 *
 * Grounded in the actual obra/superpowers repository (plugin v7): each skill's
 * workflow, triggers and iron laws are distilled from the real SKILL.md files.
 * Maestro exposes these as an MCP tool (`apply_superpowers_skill`) so any
 * MCP client gets the discipline layer, not just Claude Code.
 */
import type { SuperpowersSkill, SuperpowersSkillId } from './types';

export const SUPERPOWERS_SKILLS: SuperpowersSkill[] = [
  {
    id: 'brainstorming',
    name: 'Brainstorming',
    purpose: 'Draw out what the human actually wants and why, before anything gets built.',
    triggers: [
      'Any creative work: new features, components, functionality, behavior changes, or planning anything new',
      'Requirements are ambiguous or the "why" is unclear',
      'Two or more plausible approaches exist and the trade-offs matter',
    ],
    workflow: [
      'Ask what you actually know — if everything non-trivial is already in the request, just do it; otherwise start the conversation',
      'Look before asking: read the referenced code/context until you can explain how it works today',
      'First message (~200 words): echo the request, add relevant findings, ask ONE open question whose answer changes the build most',
      'Converse one question at a time; only questions whose answers change what gets built',
      'Lay out 2-3 real approaches with trade-offs; recommend one; let the human pick',
      'Play it back in 200-300 word chunks, alternating with questions',
      'Size the work: small change → short design doc; project → full design doc (intent, goals/non-goals/anti-goals, constraints, approaches)',
      'Get explicit approval — then chain into writing-plans',
    ],
    ironLaws: [
      'HARD GATE: nothing gets built until the human partner approves the design doc',
      'Options steer — ask them to describe the goal first, don\u2019t guess',
      'Only what the human said goes into the doc as theirs',
    ],
    chains: ['writing-plans'],
    artifact: 'Design doc (docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md)',
  },
  {
    id: 'writing-plans',
    name: 'Writing Plans',
    purpose: 'Write implementation plans an engineer who has never seen the codebase can follow.',
    triggers: [
      'You have a spec or approved requirements for a multi-step task, before touching code',
      'Work needs to be split into independently verifiable tasks',
    ],
    workflow: [
      'Save the plan to docs/superpowers/plans/YYYY-MM-DD-<feature>.md',
      'Scope check: split independent subsystems into separate plans',
      'Map the file structure before tasks: clear boundaries, one responsibility per file',
      'Right-size tasks: smallest unit with its own test cycle and a fresh reviewer gate',
      'Write steps as single actions with checkable results (write failing test → run it → implement → run again → commit)',
      'Write the header: Goal, Architecture, Tech Stack, Spec path, Global Constraints, Review Focus',
      'Per task: exact Files (create/modify/test), Interfaces (consumes/produces, exact signatures), checkbox steps',
      'Self-review: spec coverage, one-reasonable-thing-per-step, type consistency',
      'Hand off: partner chooses subagent-driven or inline execution',
    ],
    ironLaws: [
      'A plan longer than the code it describes has written the code instead',
      'Steps that decide nothing ("TBD", "handle edge cases") are failures',
      'DRY, YAGNI, TDD, frequent commits — the plan bakes them in',
    ],
    chains: ['subagent-driven-development', 'executing-plans', 'using-git-worktrees'],
    artifact: 'Implementation plan (docs/superpowers/plans/YYYY-MM-DD-<feature>.md)',
  },
  {
    id: 'using-git-worktrees',
    name: 'Using Git Worktrees',
    purpose: 'Ensure work happens in an isolated workspace.',
    triggers: [
      'Starting feature work that needs isolation from the current workspace',
      'Before executing implementation plans',
    ],
    workflow: [
      'Detect existing isolation first (git-dir vs git-common-dir, submodule guard)',
      'If not isolated, get consent: "Want me to set up an isolated worktree?"',
      'Prefer native worktree tools of the harness when available',
      'Fall back to git worktree add into an ignored directory (.worktrees/) — verify git check-ignore first',
      'Auto-detect project setup (install, build) inside the worktree',
      'Verify a clean baseline: run the full test suite; failures → report and ask',
    ],
    ironLaws: [
      'Never fight the harness — use native tools before raw git',
      'A dirty baseline makes every later failure ambiguous',
      'An unignored worktree directory commits the whole tree into the repo',
    ],
    chains: ['subagent-driven-development', 'executing-plans'],
    artifact: 'Isolated worktree on a feature branch',
  },
  {
    id: 'test-driven-development',
    name: 'Test-Driven Development',
    purpose: 'Enforce RED → GREEN → REFACTOR for every behavior change.',
    triggers: [
      'Implementing any feature or bugfix, before writing implementation code',
      'Any new behavior that can be specified',
    ],
    workflow: [
      'RED: write one minimal test for one behavior — clear name, real code, no mocks unless unavoidable',
      'Verify RED (mandatory): run it, confirm it fails because the feature is missing — not because it errors',
      'GREEN: write the simplest code that passes',
      'Verify GREEN (mandatory): your test passes AND the whole project suite passes, output read in full',
      'REFACTOR: only after green — remove duplication, improve names, keep green',
      'Repeat for the next behavior',
    ],
    ironLaws: [
      'NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST',
      'Wrote code before the test? Delete it. Not "keep as reference" — delete',
      'A test that passes immediately tests existing behavior — fix the test',
      'Never fix bugs without a test that reproduces them',
    ],
    chains: ['verification-before-completion'],
    artifact: 'A green test suite that specifies the behavior',
  },
  {
    id: 'subagent-driven-development',
    name: 'Subagent-Driven Development',
    purpose: 'Execute a plan with a fresh implementer subagent per task, a review after each task, and a whole-branch review at the end.',
    triggers: [
      'Executing implementation plans with independent tasks',
      'Work large enough that fresh context per task improves quality',
    ],
    workflow: [
      'Setup: worktree, SDD workspace, progress ledger; read plan + spec; pre-flight conflict scan',
      'Per task: record BASE SHA, extract the task brief, dispatch ONE implementer subagent (never parallel, never the whole plan file)',
      'Implementer works the brief — brief is the single source of requirements',
      'On DONE: generate a review package (BASE..HEAD diff) and dispatch the task reviewer',
      'Review needs BOTH verdicts: spec compliance AND code quality',
      'Fix loop on spec failures or Critical/Important findings (capped rounds)',
      'Complete: append ledger line — never advance with open Critical/Important findings',
      'Final: whole-branch review on the most capable model, then finishing-a-development-branch',
    ],
    ironLaws: [
      'Continuous execution: only four things stop you (irreversible ops, security-sensitive actions, out-of-worktree side effects, a plan so broken every path is a guess)',
      'Rulings, not stalls: every decision ledgered as Ruling — why — cost if wrong',
      'The ledger survives compaction — controllers that lost their place re-dispatched entire completed sequences',
      'Never make a subagent read the whole plan; never paste session history',
    ],
    chains: ['using-git-worktrees', 'test-driven-development', 'requesting-code-review', 'finishing-a-development-branch'],
    artifact: 'Progress ledger + reviewed commits per task',
  },
  {
    id: 'executing-plans',
    name: 'Executing Plans',
    purpose: 'Inline plan execution: no per-task implementers, one fresh-context review of the whole branch at the end.',
    triggers: [
      'Your human partner chose inline execution, or no subagent tool is available',
    ],
    workflow: [
      'Setup: worktree, ledger, read plan + spec, load test-driven-development',
      'Per task: extract brief + BASE SHA',
      'Work steps in RED-GREEN order; run every command and compare against each Expected: line',
      'Code wrong → systematic-debugging (never patch the symptom); plan wrong → rule the smallest spec-satisfying change and ledger it',
      'Completion contract: every named test ran and was read, final suite green, every Expected compared, every deviation has a Ruling',
      'Final whole-branch review from a review package; Critical/Important → one fix pass (RED→GREEN each)',
      'Collect every Ruling into the final message; clean up; finishing-a-development-branch',
    ],
    ironLaws: [
      'The plan already did the thinking — execute it exactly',
      'A test you never saw fail proves nothing',
      'BASE is never HEAD~1 — that silently truncates multi-commit tasks',
    ],
    chains: ['test-driven-development', 'systematic-debugging', 'requesting-code-review', 'finishing-a-development-branch'],
    artifact: 'Completed plan checklist + ledger of rulings',
  },
  {
    id: 'systematic-debugging',
    name: 'Systematic Debugging',
    purpose: 'Find the root cause before any fix. Symptom fixes are failure.',
    triggers: [
      'Any bug, test failure, or unexpected behavior — before proposing fixes',
      'Especially under time pressure, or after previous fixes failed',
    ],
    workflow: [
      'Phase 1 — Root Cause Investigation: read error messages completely; reproduce consistently; check recent changes (git diff); instrument component boundaries; trace bad values backward to their source',
      'Phase 2 — Pattern Analysis: find a working example of the same thing in this codebase; list every difference',
      'Phase 3 — Hypothesis & Test: one specific written hypothesis; smallest possible test; one variable at a time; a failed hypothesis produces a NEW hypothesis — never stacked fixes',
      'Phase 4 — Implementation: create a failing test case first (TDD), implement the single fix, then verify (verification-before-completion)',
      'If ≥3 fixes have failed: STOP — question the architecture with your partner. That is not a failed hypothesis, it is a wrong architecture',
    ],
    ironLaws: [
      'NO FIXES WITHOUT ROOT CAUSE INVESTIGATION FIRST',
      '95% of "no root cause" cases are incomplete investigation',
      'Never stack fixes on top of failed fixes',
    ],
    chains: ['test-driven-development', 'verification-before-completion'],
    artifact: 'A root-cause explanation + a regression test that reproduces the bug',
  },
  {
    id: 'requesting-code-review',
    name: 'Requesting Code Review',
    purpose: 'Dispatch an independent reviewer with precisely crafted context — never your session history.',
    triggers: [
      'After completing each task in subagent-driven development',
      'After major features; before merge to main',
      'Optional: when stuck, before refactoring, after complex bugs',
    ],
    workflow: [
      'Get SHAs: BASE_SHA (merge-base with main or last commit) and HEAD_SHA',
      'Dispatch a reviewer with: description, plan/requirements, BASE_SHA, HEAD_SHA — the diff is the review target',
      'Act on findings: Critical → fix immediately; Important → fix before proceeding; Minor → note for later',
      'Push back with reasoning if the reviewer is wrong',
    ],
    ironLaws: [
      'Never skip review because "it\u2019s simple"',
      'Never proceed with unfixed Important findings',
      'The reviewer gets a crafted brief, never your context window',
    ],
    chains: ['receiving-code-review'],
    artifact: 'Review findings classified Critical/Important/Minor',
  },
  {
    id: 'receiving-code-review',
    name: 'Receiving Code Review',
    purpose: 'Treat review as technical evaluation, not performance. Verify before implementing; ask before assuming.',
    triggers: [
      'You received code review feedback, before implementing suggestions',
      'Especially when feedback seems unclear or technically questionable',
    ],
    workflow: [
      'READ the complete feedback without reacting',
      'UNDERSTAND: restate each item in your own words or ask',
      'VERIFY every item against codebase reality',
      'EVALUATE: is it technically sound for THIS codebase?',
      'RESPOND: technical acknowledgment or reasoned pushback',
      'IMPLEMENT one item at a time, testing each (order: blocking → simple → complex)',
    ],
    ironLaws: [
      'NEVER "You\u2019re absolutely right!", "Great point!", or gratitude — state the fix instead',
      'If ANY item is unclear, stop: clarify all items first (partial understanding = wrong implementation)',
      'External feedback: be skeptical, but check carefully — does it break things? Is it YAGNI?',
    ],
    chains: [],
    artifact: 'Verified, evaluated, implemented-or-rebutted findings',
  },
  {
    id: 'verification-before-completion',
    name: 'Verification Before Completion',
    purpose: 'Evidence before claims, always.',
    triggers: [
      'About to claim work is complete, fixed, or passing',
      'Before committing or creating PRs',
    ],
    workflow: [
      'IDENTIFY: what command proves this claim?',
      'RUN: execute the FULL command fresh — now, not earlier',
      'READ: the full output; check exit codes; count failures',
      'VERIFY: does the output actually confirm the claim?',
      'Only then make the claim — otherwise state the actual status with evidence',
    ],
    ironLaws: [
      'NO COMPLETION CLAIMS WITHOUT FRESH VERIFICATION EVIDENCE',
      'Red flags: "should", "probably", "seems to", premature "Done!"',
      'Regression tests must be proven red-green (write → pass → revert fix → MUST FAIL → restore → pass)',
      'Never trust agent success reports — check the VCS diff',
    ],
    chains: ['finishing-a-development-branch'],
    artifact: 'Fresh verification evidence attached to every claim',
  },
  {
    id: 'finishing-a-development-branch',
    name: 'Finishing a Development Branch',
    purpose: 'Decide how completed, green work integrates.',
    triggers: [
      'Implementation complete, all tests pass, integration decision needed',
    ],
    workflow: [
      'Run the full test suite — the menu comes after a green suite',
      'Detect environment and the true base branch (merging into the wrong base is expensive)',
      'Present exactly the options: merge locally / push + create PR / keep as-is — the decision is the human\u2019s',
      'Execute the choice; on merge, run tests on the merged result (failure stops everything)',
      'Clean up worktrees (only ones you own); never force-discard without explicit confirmation',
    ],
    ironLaws: [
      '"Tests passed earlier this session" is not verification',
      'The integration decision belongs to the human partner',
      'Never --force on your own initiative',
    ],
    chains: [],
    artifact: 'Merged branch or PR, cleaned workspace',
  },
];

export const SUPERPOWERS_MAP: Record<SuperpowersSkillId, SuperpowersSkill> = SUPERPOWERS_SKILLS.reduce(
  (acc, s) => {
    acc[s.id] = s;
    return acc;
  },
  {} as Record<SuperpowersSkillId, SuperpowersSkill>
);

export function getSkill(id: string): SuperpowersSkill | undefined {
  return SUPERPOWERS_MAP[id as SuperpowersSkillId];
}

/** The canonical "situation → skill" routing table from the Master Instructions §10. */
export const SITUATION_SKILL_ROUTES: { situation: string; skillId: SuperpowersSkillId }[] = [
  { situation: 'Ambiguous feature, unclear requirements, creative work', skillId: 'brainstorming' },
  { situation: 'Approved feature, spec ready, multi-step work', skillId: 'writing-plans' },
  { situation: 'Work needs isolation from the current workspace', skillId: 'using-git-worktrees' },
  { situation: 'New behavior to implement', skillId: 'test-driven-development' },
  { situation: 'Multi-task implementation with independent tasks', skillId: 'subagent-driven-development' },
  { situation: 'Direct plan execution chosen (inline)', skillId: 'executing-plans' },
  { situation: 'Unexpected failure, bug, or test failure', skillId: 'systematic-debugging' },
  { situation: 'Work requiring independent verification', skillId: 'requesting-code-review' },
  { situation: 'Review feedback received', skillId: 'receiving-code-review' },
  { situation: 'About to claim completion', skillId: 'verification-before-completion' },
  { situation: 'Implementation complete, branch needs finishing', skillId: 'finishing-a-development-branch' },
];
