/**
 * Maestro Engine — the Decision Engine.
 *
 * Deterministic, explainable scoring of capabilities against the CURRENT
 * problem, phase and shared context. Every recommendation carries the factors
 * that produced it, so the orchestrator (LLM or human) can audit the reasoning.
 *
 * This engine never hard-codes a pipeline: it asks
 * «Which capability improves this decision or problem right now?»
 */
import { CAPABILITIES, CAPABILITY_MAP, getCapability } from './capabilities';
import { INTENT_LABELS, INTENT_SIGNALS, buildWorkflow, nextPhaseInWorkflow } from './phases';
import { SUPERPOWERS_MAP, SITUATION_SKILL_ROUTES } from './superpowers';
import type {
  Capability,
  CapabilityId,
  CapabilityRecommendation,
  ContextEntry,
  EvidenceEntry,
  Factor,
  Intent,
  IntentScore,
  NextAction,
  OrchestrationPlan,
  Phase,
  SessionState,
  SuperpowersSkill,
  SuperpowersSkillId,
  UsageEntry,
  WorkflowStep,
} from './types';

/* ------------------------------------------------------------------ */
/* Text matching                                                       */
/* ------------------------------------------------------------------ */

function normalize(text: string): string {
  return ` ${text.toLowerCase().replace(/[^\w\s'’-]/g, ' ').replace(/\s+/g, ' ')} `;
}

function containsPhrase(haystack: string, phrase: string): boolean {
  return haystack.includes(` ${phrase} `) || haystack.includes(` ${phrase}s `);
}

/* ------------------------------------------------------------------ */
/* Intent classification                                               */
/* ------------------------------------------------------------------ */

export function classifyIntent(task: string): IntentScore[] {
  const text = normalize(task);
  const scores = (Object.keys(INTENT_SIGNALS) as Intent[]).map((intent) => {
    const matched: string[] = [];
    let score = 0;
    for (const signal of INTENT_SIGNALS[intent]) {
      if (containsPhrase(text, signal)) {
        matched.push(signal);
        score += signal.includes(' ') ? 3 : 1;
      }
    }
    return { intent, score, matched };
  });

  const total = scores.reduce((sum, s) => sum + s.score, 0);
  return scores
    .map((s) => ({
      intent: s.intent,
      score: s.score,
      matchedSignals: s.matched,
      rationale:
        s.score === 0
          ? 'No direct signals detected.'
          : `Matched: ${s.matched.map((m) => `«${m}»`).join(', ')}.`,
    }))
    .sort((a, b) => b.score - a.score)
    .map((s) => ({ ...s, score: total === 0 ? 0 : Math.round((s.score / total) * 100) }));
}

/* ------------------------------------------------------------------ */
/* Capability scoring                                                  */
/* ------------------------------------------------------------------ */

export interface ScoringInput {
  task: string;
  phase?: Phase;
  intent?: Intent;
  /** Capabilities already active in this orbit — complements get boosted. */
  activeCapabilityIds?: CapabilityId[];
  /** Usage history — resolved investigations get a redundancy penalty. */
  history?: UsageEntry[];
  /** Open context entries (questions, blockers) — matching capabilities get a novelty boost. */
  entries?: ContextEntry[];
  /** Capabilities to always exclude from results. */
  exclude?: CapabilityId[];
}

export function scoreCapabilities(input: ScoringInput): CapabilityRecommendation[] {
  const text = normalize(input.task);
  const entriesText = normalize((input.entries ?? []).map((e) => e.content).join(' '));
  const openQuestions = (input.entries ?? []).filter(
    (e) => e.kind === 'question' || e.kind === 'blocker'
  );
  const history = input.history ?? [];
  const active = new Set(input.activeCapabilityIds ?? []);
  const exclude = new Set(input.exclude ?? []);

  const recommendations = CAPABILITIES.filter((cap) => !exclude.has(cap.id)).map((cap) => {
    const factors: Factor[] = [];

    // 1) Signal match against the task text
    const matchedSignals = cap.signals.filter((s) => containsPhrase(text, s));
    const signalWeight = matchedSignals.reduce(
      (sum, s) => sum + (s.includes(' ') ? 14 : 10),
      0
    );
    if (matchedSignals.length > 0) {
      factors.push({
        type: 'signal',
        weight: signalWeight,
        note: `Task matches ${matchedSignals.length} capability signal${matchedSignals.length > 1 ? 's' : ''}: ${matchedSignals
          .slice(0, 4)
          .map((s) => `«${s}»`)
          .join(', ')}${matchedSignals.length > 4 ? '…' : ''}`,
      });
    }

    // 2) Phase affinity
    const phaseAffinity = input.phase ? cap.stageAffinity[input.phase] ?? 0 : 0;
    if (phaseAffinity > 0 && input.phase) {
      factors.push({
        type: 'phase',
        weight: Math.round(phaseAffinity * 22),
        note: `Strong fit for the current «${input.phase}» phase (affinity ${phaseAffinity}).`,
      });
    }

    // 3) Intent affinity
    const intentAffinity = input.intent ? cap.intentAffinity[input.intent] ?? 0 : 0;
    if (intentAffinity > 0 && input.intent) {
      factors.push({
        type: 'intent',
        weight: Math.round(intentAffinity * 18),
        note: `Well suited to «${INTENT_LABELS[input.intent]}» tasks (affinity ${intentAffinity}).`,
      });
    }

    // 4) Complementarity with active capabilities
    const activeComplements = cap.complements.filter((c) => active.has(c));
    if (activeComplements.length > 0) {
      factors.push({
        type: 'complement',
        weight: Math.min(activeComplements.length * 8, 16),
        note: `Complements capabilities already in play: ${activeComplements
          .map((c) => CAPABILITY_MAP[c].name)
          .join(', ')}.`,
      });
    }

    // 5) History: resolved → redundancy penalty; open → re-entry boost
    const usage = history.filter((h) => h.capability === cap.id);
    if (usage.length > 0) {
      const resolved = usage.every((u) => u.resolved);
      if (resolved && matchedSignals.length === 0) {
        factors.push({
          type: 'history',
          weight: -10,
          note: `Already investigated this session and resolved — deprioritized unless new signals appear (tools are reusable on demand).`,
        });
      } else if (!resolved) {
        factors.push({
          type: 'history',
          weight: 8,
          note: `Previously engaged with open threads — re-enter to consolidate findings.`,
        });
      }
    }

    // 6) Novelty: open questions/blockers that match this capability's signals
    if (openQuestions.length > 0) {
      const questionHits = cap.signals.filter((s) => containsPhrase(entriesText, s));
      if (questionHits.length > 0) {
        factors.push({
          type: 'novelty',
          weight: Math.min(questionHits.length * 5, 12),
          note: `${openQuestions.length} open item${openQuestions.length > 1 ? 's' : ''} in shared context touch this capability\u2019s domain.`,
        });
      }
    }

    const raw = factors.reduce((sum, f) => sum + f.weight, 0);
    const score = Math.max(0, Math.min(100, raw));
    return { capability: cap, score, factors, howToUse: cap.usage };
  });

  const sorted = recommendations.sort((a, b) => b.score - a.score);
  return sorted.map((rec, idx) => ({
    ...rec,
    role: rec.score >= 55 && idx < 4 ? 'primary' : rec.score >= 30 ? 'supporting' : 'background',
  }));
}

/* ------------------------------------------------------------------ */
/* Plan building                                                       */
/* ------------------------------------------------------------------ */

function detectComplexity(task: string, workflow: WorkflowStep[]): 'small' | 'medium' | 'large' {
  const words = task.trim().split(/\s+/).length;
  const breadthSignals = [' and ', ' plus ', 'also', 'multiple', 'several', 'end-to-end', 'full', 'system'];
  const text = normalize(task);
  const breadth = breadthSignals.filter((s) => text.includes(s)).length;
  const nonOptional = workflow.filter((s) => !s.optional).length;
  const score = (words > 40 ? 2 : words > 18 ? 1 : 0) + breadth + (nonOptional > 7 ? 2 : nonOptional > 5 ? 1 : 0);
  if (score >= 5) return 'large';
  if (score >= 2) return 'medium';
  return 'small';
}

export function skillsForIntent(intent: Intent, task: string): { skill: SuperpowersSkill; trigger: string }[] {
  const text = normalize(task);
  const picks: { id: SuperpowersSkillId; trigger: string }[] = [];

  const add = (id: SuperpowersSkillId, trigger: string) => {
    if (!picks.some((p) => p.id === id)) picks.push({ id, trigger });
  };

  switch (intent) {
    case 'greenfield-feature':
      add('brainstorming', 'Ambiguous/creative work — nothing gets built before the design doc is approved');
      add('writing-plans', 'Once the feature is approved — plan before touching code');
      add('test-driven-development', 'New behavior — RED → GREEN → REFACTOR');
      add('subagent-driven-development', 'If the plan splits into independent tasks');
      add('verification-before-completion', 'Before claiming the feature works');
      break;
    case 'bugfix':
      add('systematic-debugging', 'Unexpected failure — root cause before any fix');
      add('test-driven-development', 'The fix must start with a failing test that reproduces the bug');
      add('verification-before-completion', 'Before claiming the bug is fixed');
      break;
    case 'refactor':
      add('writing-plans', 'Structure the refactor into safe steps');
      add('requesting-code-review', 'Refactors deserve an independent structural review');
      break;
    case 'investigation':
      add('brainstorming', 'If the investigation surface is ambiguous — clarify the question first');
      break;
    case 'design-overhaul':
      add('brainstorming', 'Design direction needs alignment before pixels');
      add('verification-before-completion', 'Verify the new experience in a real browser');
      break;
    case 'security-hardening':
      add('test-driven-development', 'Security fixes get regression tests');
      add('verification-before-completion', 'Re-verify after hardening');
      break;
    case 'review-verification':
      add('verification-before-completion', 'The whole task IS verification — fresh evidence for every claim');
      add('requesting-code-review', 'Independent review of the change');
      add('receiving-code-review', 'Process findings technically, verify before implementing');
      break;
    case 'performance':
      add('systematic-debugging', 'Slow is a bug — find the bottleneck\u2019s root cause');
      add('verification-before-completion', 'Numbers before claims: baseline vs after');
      break;
    case 'migration':
      add('writing-plans', 'Migrations are multi-step plans with compatibility checkpoints');
      add('test-driven-development', 'Regression protection while stepping through versions');
      break;
    case 'documentation':
      add('requesting-code-review', 'Docs deserve review too — accuracy is the bar');
      break;
  }

  // Situational additions driven by task text
  if (containsPhrase(text, 'branch') || containsPhrase(text, 'merge') || containsPhrase(text, 'pr')) {
    add('finishing-a-development-branch', 'Integration decision approaching — tests first, then options');
  }
  if (containsPhrase(text, 'review feedback') || containsPhrase(text, 'reviewer said')) {
    add('receiving-code-review', 'Feedback received — verify against codebase reality before implementing');
  }

  return picks
    .map((p) => ({ skill: SUPERPOWERS_MAP[p.id], trigger: p.trigger }))
    .filter((p) => Boolean(p.skill));
}

export function acceptanceCriteriaFor(task: string, intent: Intent): string[] {
  const text = normalize(task);
  const base = [
    'Happy path: the core workflow succeeds end-to-end',
    'Invalid input: malformed/hostile input is rejected with clear feedback',
    'Loading state: async operations show progress, never a frozen UI',
    'Error state: failures surface actionable messages, not stack traces',
    'Empty state: zero-data screens explain what happens next',
    'Responsive behaviour: layout holds from mobile to desktop',
    'Accessibility: keyboard navigable, labeled, contrast-safe',
    'Performance: acceptable latency for the interaction class',
    'Regression protection: existing workflows still pass',
  ];
  const extras: string[] = [];
  if (containsPhrase(text, 'auth') || containsPhrase(text, 'login') || containsPhrase(text, 'user')) {
    extras.push('Security: authentication and authorization behave correctly on every affected route');
  }
  if (containsPhrase(text, 'payment') || containsPhrase(text, 'checkout') || containsPhrase(text, 'order')) {
    extras.push('Data integrity: no partial writes or double-charges under failure conditions');
  }
  if (intent === 'performance') {
    extras.push('Measured: before/after numbers from the real environment recorded as evidence');
  }
  if (intent === 'migration') {
    extras.push('Compatibility: existing consumers/API contracts unaffected or explicitly versioned');
  }
  if (intent === 'security-hardening') {
    extras.push('Abuse scenarios: rate limits, injection, CORS and exposure re-tested adversarially');
  }
  return [...base, ...extras];
}

export function risksFor(task: string, intent: Intent): string[] {
  const text = normalize(task);
  const risks: string[] = [];
  const add = (r: string) => {
    if (!risks.includes(r)) risks.push(r);
  };

  if (containsPhrase(text, 'auth') || containsPhrase(text, 'session') || containsPhrase(text, 'token')) {
    add('Auth/session changes are security-critical — schedule a Cloudflare Security Audit before completion.');
  }
  if (containsPhrase(text, 'database') || containsPhrase(text, 'schema') || containsPhrase(text, 'migration')) {
    add('Schema changes must remain backward compatible with existing data and consumers.');
  }
  if (containsPhrase(text, 'payment') || containsPhrase(text, 'money') || containsPhrase(text, 'checkout')) {
    add('Financial flows need failure-path tests (timeouts, retries, partial failures).');
  }
  if (intent === 'bugfix') {
    add('Risk of symptom patching: require reproduction evidence + root-cause explanation before the fix.');
  }
  if (intent === 'refactor') {
    add('Refactor risk: behavior drift — every step must keep the suite green.');
  }
  if (intent === 'greenfield-feature') {
    add('Scope creep: without an approved design doc, "one more thing" compounds.');
    add('Generic UX: Hallmark check needed to avoid default-looking interfaces.');
  }
  if (intent === 'migration') {
    add('Undocumented behavior differences are the primary migration failure mode.');
  }
  add('Untested claims: completion without fresh evidence is a lie with extra steps.');
  return risks;
}

export function openQuestionsFor(task: string, intent: Intent): string[] {
  const text = normalize(task);
  const questions: string[] = [];
  const add = (q: string) => {
    if (!questions.includes(q)) questions.push(q);
  };

  if (!containsPhrase(text, 'test')) {
    add('What is the test strategy — which behaviors get pinned first?');
  }
  if (containsPhrase(text, 'ui') || containsPhrase(text, 'page') || containsPhrase(text, 'screen') || intent === 'design-overhaul') {
    add('Which states (loading/empty/error) are expected, and what does success look like visually?');
  }
  if (intent === 'greenfield-feature') {
    add('What are the goals, non-goals and anti-goals of this feature?');
  }
  if (intent === 'bugfix') {
    add('What are the exact reproduction steps, and what changed recently near the failure?');
  }
  if (intent === 'performance') {
    add('What is the measured baseline, and what is the target number?');
  }
  add('Who verifies acceptance, and against which criteria?');
  return questions;
}

export interface PlanInput {
  task: string;
  projectContext?: string;
  constraints?: string;
}

export function buildPlan(input: PlanInput): OrchestrationPlan {
  const fullText = [input.task, input.projectContext ?? '', input.constraints ?? ''].join(' ');
  const intentScores = classifyIntent(fullText);
  const top = intentScores[0];
  const second = intentScores[1];
  const intent: Intent = top.score > 0 ? top.intent : 'greenfield-feature';
  const confidence =
    top.score === 0
      ? 0.3
      : Math.min(0.98, Math.max(0.4, top.score === 0 ? 0.4 : top.score / (top.score + (second?.score ?? 0))));

  const workflow = buildWorkflow(intent);
  const capabilities = scoreCapabilities({
    task: fullText,
    phase: workflow[0]?.phase,
    intent,
  });
  const skills = skillsForIntent(intent, fullText);
  const complexity = detectComplexity(fullText, workflow);
  const acceptanceCriteria = acceptanceCriteriaFor(fullText, intent);
  const risks = risksFor(fullText, intent);
  const openQuestions = openQuestionsFor(fullText, intent);

  const initialState: SessionState = {
    task: fullText,
    intent,
    phase: workflow[0]?.phase ?? 'research',
    craftPhase: 'study',
    workflow,
    entries: [],
    evidence: [],
    history: [],
  };
  const firstActions = nextActions(initialState);

  const summary = `This is a ${INTENT_LABELS[intent].toLowerCase()} task${complexity !== 'medium' ? ` (${complexity} scope)` : ''
    }. Recommended path: ${workflow.map((s) => s.phase).join(' → ')}. Start with ${firstActions[0]?.action ?? 'research'
    } — and record every finding so later steps inherit the evidence.`;

  return {
    task: input.task,
    summary,
    intent,
    intentLabel: INTENT_LABELS[intent],
    intentScores: intentScores.slice(0, 4).filter((s) => s.score > 0),
    confidence,
    complexity,
    workflow,
    capabilities: capabilities.filter((c) => c.score > 0).slice(0, 8),
    skills,
    firstActions: firstActions.slice(0, 4),
    acceptanceCriteria,
    risks,
    openQuestions,
  };
}

/* ------------------------------------------------------------------ */
/* Next actions — the adaptive "what happens now" engine               */
/* ------------------------------------------------------------------ */

const PHASE_ACTION_TEMPLATES: Record<Phase, Omit<NextAction, 'id' | 'alternatives'>> = {
  research: {
    phase: 'research',
    action: 'Run the research bundle',
    detail:
      'Pick the questions that block decisions, then: BYOX for internals and trade-offs, REA for product references, Scrapling for public web evidence, Taste for design references, Context7 for verified API docs. Record every answer as a finding with its source.',
    capabilityIds: ['build-your-own-x', 'rea', 'scrapling', 'taste', 'context7'],
    skillIds: [],
    rationale: 'Evidence gathered now prevents guessing later. Research findings flow into clarify/plan.',
  },
  understand: {
    phase: 'understand',
    action: 'Map the codebase before touching it',
    detail:
      'Understand Anything: trace the relevant flows (entry points, data flow, callers). Graphify: map dependencies and blast radius around the change site. Record the architecture facts that constrain the solution.',
    capabilityIds: ['understand-anything', 'graphify', 'context7'],
    skillIds: [],
    rationale: '«Understand it first» — significant changes to un-understood code are gambles.',
  },
  clarify: {
    phase: 'clarify',
    action: 'Brainstorm and lock the design',
    detail:
      'Echo the request + findings so far. Ask the questions whose answers change the build (one at a time). Lay out 2-3 approaches with trade-offs, recommend one, get explicit approval. Hard gate: nothing gets built before the design doc is approved.',
    capabilityIds: ['superpowers', 'rea', 'karpathy', 'taste'],
    skillIds: ['brainstorming'],
    rationale: 'Ambiguity resolved by guessing becomes rework. The design doc is the contract.',
  },
  plan: {
    phase: 'plan',
    action: 'Write the implementation plan',
    detail:
      'Right-size tasks (each with its own test cycle), exact files and interfaces per task, Review Focus with uncovered failure modes. Run a Ponytail pass: is every abstraction necessary? Choose execution mode: subagent-driven or inline.',
    capabilityIds: ['superpowers', 'gstack', 'ponytail', 'understand-anything'],
    skillIds: ['writing-plans'],
    rationale: 'The plan already did the thinking — execution becomes verification, not improvisation.',
  },
  design: {
    phase: 'design',
    action: 'Set the design direction',
    detail:
      'Taste: assemble 3-5 references, extract type scale, spacing rhythm, colour roles, motion vocabulary. Hallmark: define the signature moment and check for generic patterns. REA: validate journeys against real products. Record design tokens + rationale.',
    capabilityIds: ['taste', 'hallmark', 'rea', 'impeccable'],
    skillIds: [],
    rationale: 'Direction before decoration — grounded references prevent generic output and blind copying.',
  },
  build: {
    phase: 'build',
    action: 'Implement with TDD',
    detail:
      'RED: write one minimal test, run it, WATCH IT FAIL. GREEN: simplest code that passes; run the whole suite. REFACTOR: keep green. gstack: parallelize independent tasks with fresh-context subagents. Context7: verify API usage against docs for the exact version.',
    capabilityIds: ['superpowers', 'gstack', 'context7', 'ponytail', 'impeccable'],
    skillIds: ['test-driven-development'],
    rationale: 'TDD is the discipline engine of implementation — no production code without a failing test first.',
  },
  test: {
    phase: 'test',
    action: 'Verify real behavior',
    detail:
      'Run the full suite, read the output, count failures. Playwright: drive the core user journeys in the real browser — happy path, failure paths, states, responsive. Record results as evidence entries (claim + status + detail).',
    capabilityIds: ['playwright', 'superpowers', 'impeccable'],
    skillIds: ['verification-before-completion'],
    rationale: 'Code inspection, static analysis and claims are never sufficient — test the running application.',
  },
  audit: {
    phase: 'audit',
    action: 'Run the security sweep',
    detail:
      'Cloudflare Security Audit against the change surface: authentication, authorization, input validation, API exposure, secrets, headers, CORS, sessions, rate limits, abuse scenarios. Classify findings by severity; feed fixes back into build; re-verify after fixes.',
    capabilityIds: ['cloudflare-security-audit', 'understand-anything', 'context7', 'playwright'],
    skillIds: [],
    rationale: 'Security findings feed back into the loop and are verified after fixes.',
  },
  review: {
    phase: 'review',
    action: 'Get an independent review',
    detail:
      'Dispatch a reviewer with the diff (BASE..HEAD), the plan and requirements — never your session history. Process findings: Critical → fix now, Important → fix before proceeding, Minor → note. Verify each finding against the codebase before implementing; push back with reasons when the reviewer is wrong.',
    capabilityIds: ['superpowers', 'ponytail', 'understand-anything', 'hallmark'],
    skillIds: ['requesting-code-review', 'receiving-code-review'],
    rationale: 'Fresh eyes catch what context blindness hides.',
  },
  refine: {
    phase: 'refine',
    action: 'Close each discovered issue with the right capability',
    detail:
      'For each issue from checks/reviews: pick the capability that owns it (Impeccable for UX, Hallmark for design identity, systematic-debugging for behavior, Ponytail for complexity), fix, then RE-CHECK. The loop exits only when acceptance criteria are verified.',
    capabilityIds: ['craft-anything', 'impeccable', 'hallmark', 'superpowers'],
    skillIds: ['systematic-debugging'],
    rationale: 'Refine is not "polish later" — it is closing issues with the right specialist and re-verifying.',
  },
  complete: {
    phase: 'complete',
    action: 'Verify, report, finish',
    detail:
      'Verification-before-completion: fresh evidence for every claim (run the command NOW, read output, compare). Produce the evidence report (implemented / verified / test results / security / UX / review / limitations / blockers). Then finishing-a-development-branch: green suite → present merge/PR/keep options.',
    capabilityIds: ['superpowers', 'playwright'],
    skillIds: ['verification-before-completion', 'finishing-a-development-branch'],
    rationale: 'Completion is a claim about reality — it requires fresh evidence and explicit limitations.',
  },
};

export function nextActions(state: SessionState, limit = 5): NextAction[] {
  const actions: NextAction[] = [];
  const push = (a: Omit<NextAction, 'id' | 'alternatives'>, alternatives: string[] = []) => {
    actions.push({ ...a, alternatives, id: `act-${actions.length + 1}` });
  };

  // 1) Blockers always jump the queue
  const blockers = state.entries.filter((e) => e.kind === 'blocker');
  if (blockers.length > 0) {
    push(
      {
        phase: state.phase,
        action: 'Resolve the blocker at its root',
        detail: `Blocker: «${blockers[blockers.length - 1].content}». Systematic debugging: read the error completely, reproduce, check recent changes, instrument boundaries, trace the bad value to its source. One hypothesis at a time — never stack fixes.`,
        capabilityIds: ['understand-anything', 'graphify', 'context7', 'superpowers'],
        skillIds: ['systematic-debugging'],
        rationale: 'Blockers halt progress; root-cause resolution beats symptom patching.',
      },
      ['If ≥3 fixes have failed: stop — question the architecture with your partner.']
    );
  }

  // 2) Unresolved questions in early phases → clarify
  const questions = state.entries.filter((e) => e.kind === 'question');
  const phaseIdx = state.workflow.findIndex((s) => s.phase === state.phase);
  const beforeBuild = phaseIdx === -1 || state.workflow.slice(0, phaseIdx).some((s) => s.phase === 'build');
  if (questions.length > 0 && beforeBuild) {
    push(
      {
        phase: 'clarify',
        action: `Answer ${questions.length} open question${questions.length > 1 ? 's' : ''} before building`,
        detail: `Open questions: ${questions.slice(-3).map((q) => `«${q.content}»`).join(' · ')}. Brainstorming discipline: one question at a time, only questions whose answers change what gets built. Record decisions as decisions.`,
        capabilityIds: ['superpowers', 'rea', 'karpathy'],
        skillIds: ['brainstorming'],
        rationale: 'Building on unanswered questions is guessing with extra steps.',
      },
      ['If the human is unavailable and the question is non-blocking: record the assumption explicitly and continue.']
    );
  }

  // 3) The phase's own template
  const template = PHASE_ACTION_TEMPLATES[state.phase];
  if (template) {
    const scored = scoreCapabilities({
      task: state.task,
      phase: state.phase,
      intent: state.intent,
      entries: state.entries,
      history: state.history,
      activeCapabilityIds: template.capabilityIds,
    });
    const topScored = scored.filter((s) => s.role !== 'background').slice(0, 3).map((s) => s.capability.id);
    const merged = Array.from(new Set([...template.capabilityIds, ...topScored]));
    push(
      { ...template, capabilityIds: merged.slice(0, 7) },
      [
        `Phase not required? If its entry signal is absent, advance to «${nextPhaseInWorkflow(state.phase, state.workflow)}» instead.`,
        'Tools are reusable — re-enter any earlier phase when new evidence demands it.',
      ]
    );
  }

  // 4) Evidence nudges near completion
  const unverified = state.evidence.filter((e) => e.status === 'unverified');
  if (['test', 'review', 'refine', 'complete'].includes(state.phase) && unverified.length > 0) {
    push(
      {
        phase: 'complete',
        action: `Convert ${unverified.length} unverified claim${unverified.length > 1 ? 's' : ''} into evidence`,
        detail: `Unverified: ${unverified.slice(-3).map((e) => `«${e.claim}»`).join(' · ')}. For each: identify the command that proves it, run it fresh, read the output, record the verdict. «Not verified» must be stated explicitly if evidence cannot be produced.`,
        capabilityIds: ['playwright', 'superpowers'],
        skillIds: ['verification-before-completion'],
        rationale: 'Every important claim must be backed by evidence before completion.',
      }
    );
  }

  return actions.slice(0, limit);
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export function advancePhase(state: SessionState): Phase {
  return nextPhaseInWorkflow(state.phase, state.workflow);
}

export function situationRoute(situation: string): { skill: SuperpowersSkill; situation: string }[] {
  const text = normalize(situation);
  return SITUATION_SKILL_ROUTES.filter((r) =>
    r.situation
      .toLowerCase()
      .split(/[\s,/]+/)
      .some((w) => w.length > 4 && text.includes(w))
  ).map((r) => ({ skill: SUPERPOWERS_MAP[r.skillId], situation: r.situation }));
}

export function capabilityById(id: string): Capability | undefined {
  return getCapability(id);
}

export type { EvidenceEntry };
