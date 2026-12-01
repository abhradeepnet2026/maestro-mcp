/**
 * Maestro Engine — The Master Quality Gate (Master Instructions §25).
 *
 * Nine categories. Every item requires evidence; absence of evidence is
 * «unknown», never «pass». The gate is the last line of defense against
 * completion claims without verification.
 */
import type {
  EvidenceEntry,
  GateCategoryResult,
  GateItemResult,
  GateResult,
  GateVerdict,
  QualityGateCategory,
} from './types';

export const QUALITY_GATE: QualityGateCategory[] = [
  {
    id: 'requirements',
    label: 'Requirements',
    principle: 'Understand what is actually required — clarify, don\u2019t guess.',
    items: [
      {
        id: 'req-understood',
        question: 'Do we understand what is actually required?',
        requires: 'A restatement of the requirement confirmed by the requester, or a written spec.',
        missingAction: 'Echo the request back with your understanding; get confirmation.',
        keywords: ['requirement', 'understood', 'spec', 'restated', 'confirmed', 'goal'],
      },
      {
        id: 'req-ambiguity',
        question: 'Did we clarify ambiguity instead of guessing?',
        requires: 'Recorded decisions for every open question that affected the build.',
        missingAction: 'List open questions; run brainstorming until each has a recorded decision.',
        keywords: ['ambiguity', 'ambiguous', 'clarified', 'decision', 'question', 'brainstorm'],
      },
      {
        id: 'req-acceptance',
        question: 'Are acceptance criteria explicit and agreed?',
        requires: 'A written acceptance criteria list the requester has seen.',
        missingAction: 'Write acceptance criteria (happy path, invalid input, states, responsive, a11y) and share them.',
        keywords: ['acceptance', 'criteria', 'agreed', 'definition of done'],
      },
    ],
  },
  {
    id: 'architecture',
    label: 'Architecture',
    principle: 'As simple as reasonably possible — no simpler, no more complex.',
    items: [
      {
        id: 'arch-appropriate',
        question: 'Is the architecture appropriate for the requirements?',
        requires: 'A recorded architecture decision referencing requirements and trade-offs.',
        missingAction: 'Write a short ADR: options considered, trade-offs, decision, consequences.',
        keywords: ['architecture', 'appropriate', 'trade-off', 'tradeoff', 'adr', 'decision'],
      },
      {
        id: 'arch-no-unneeded',
        question: 'Is unnecessary complexity avoided?',
        requires: 'A Ponytail pass that listed abstractions/dependencies and marked each necessary or removable.',
        missingAction: 'Run the complexity audit: every abstraction justified or removed.',
        keywords: ['complexity', 'unnecessary', 'abstraction', 'simplified', 'ponytail', 'dependency'],
      },
      {
        id: 'arch-necessary',
        question: 'Is necessary complexity present (not removed just to shrink code)?',
        requires: 'Evidence that error handling, security, a11y and edge cases were kept where required.',
        missingAction: 'Re-check: which "simplifications" deleted necessary behavior? Restore them.',
        keywords: ['necessary', 'error handling', 'edge case', 'security', 'accessibility', 'kept'],
      },
    ],
  },
  {
    id: 'implementation',
    label: 'Implementation',
    principle: 'Understand before modifying; decide on evidence.',
    items: [
      {
        id: 'impl-understood-first',
        question: 'Was the codebase understood before significant modification?',
        requires: 'Recorded findings about the affected modules (flows, callers, dependencies).',
        missingAction: 'Run Understand Anything + Graphify on the change site; record findings.',
        keywords: ['understood', 'codebase', 'investigated', 'mapped', 'findings', 'impact'],
      },
      {
        id: 'impl-evidence',
        question: 'Were implementation decisions based on evidence (docs, investigation)?',
        requires: 'Findings citing docs (Context7), research or code investigation for non-obvious choices.',
        missingAction: 'For each non-obvious decision, attach the doc/investigation that supports it.',
        keywords: ['evidence', 'documentation', 'verified', 'investigation', 'cited'],
      },
      {
        id: 'impl-tested',
        question: 'Were appropriate tests written (TDD where applicable)?',
        requires: 'Tests that specify the new behavior, each seen failing before passing.',
        missingAction: 'Write the missing tests — watch them fail — make them pass.',
        keywords: ['test', 'tests', 'tdd', 'spec', 'unit', 'failing test', 'red', 'green'],
      },
    ],
  },
  {
    id: 'testing',
    label: 'Testing',
    principle: 'Tests must actually run — and be read.',
    items: [
      {
        id: 'test-ran',
        question: 'Did tests actually run, with output read?',
        requires: 'A fresh test run (command + exit status + summary) recorded as evidence.',
        missingAction: 'Run the full suite now; record command, output and failures by name.',
        keywords: ['ran', 'run', 'suite', 'passed', 'green', 'output', 'exit code'],
      },
      {
        id: 'test-failures',
        question: 'Were failures investigated to root cause?',
        requires: 'Root-cause explanations for every failure encountered during the work.',
        missingAction: 'Apply systematic-debugging to each unexplained failure.',
        keywords: ['failure', 'root cause', 'investigated', 'debugged', 'reproduced'],
      },
      {
        id: 'test-real-app',
        question: 'Was the actual application tested where appropriate?',
        requires: 'Browser-run journey evidence (Playwright) for user-facing changes.',
        missingAction: 'Drive the core journeys in a real browser; record what passed.',
        keywords: ['browser', 'playwright', 'e2e', 'journey', 'real app', 'clicked', 'navigated'],
      },
    ],
  },
  {
    id: 'ux',
    label: 'UX',
    principle: 'Build software for the user, not merely software that compiles.',
    items: [
      {
        id: 'ux-workflow',
        question: 'Does the workflow make sense from the user\u2019s perspective?',
        requires: 'A walked-through user journey from entry to goal.',
        missingAction: 'Walk the journey as a user; note friction; fix the worst parts.',
        keywords: ['workflow', 'journey', 'user', 'usability', 'walkthrough', 'friction'],
      },
      {
        id: 'ux-states',
        question: 'Are loading, empty, success and error states handled?',
        requires: 'Evidence of each state rendering correctly (screenshots or journey steps).',
        missingAction: 'Exercise every state; design the missing ones.',
        keywords: ['loading', 'empty', 'error state', 'success', 'states', 'skeleton', 'toast'],
      },
      {
        id: 'ux-responsive',
        question: 'Is the interface responsive and accessible?',
        requires: 'Viewport-range checks + keyboard/label/contrast verification.',
        missingAction: 'Check mobile/desktop widths; keyboard-navigate; fix labels and contrast.',
        keywords: ['responsive', 'mobile', 'desktop', 'accessible', 'accessibility', 'keyboard', 'contrast', 'a11y'],
      },
    ],
  },
  {
    id: 'security',
    label: 'Security',
    principle: 'Investigate risks; verify fixes.',
    items: [
      {
        id: 'sec-investigated',
        question: 'Were relevant security risks investigated (auth, input, secrets, CORS)?',
        requires: 'A security audit pass over the change surface with findings recorded.',
        missingAction: 'Run the Cloudflare Security Audit checklist on the change surface.',
        keywords: ['security', 'audit', 'auth', 'input validation', 'secrets', 'cors', 'rate limit', 'injection'],
      },
      {
        id: 'sec-verified',
        question: 'Were security fixes verified after implementation?',
        requires: 'Re-test evidence for each security fix (regression test or adversarial re-check).',
        missingAction: 'Re-test each fix; record the proof.',
        keywords: ['verified', 'retested', 're-tested', 'fixed', 'regression test', 'hardened'],
      },
    ],
  },
  {
    id: 'code-quality',
    label: 'Code Quality',
    principle: 'Reviewed, maintainable, no duplication or needless abstraction.',
    items: [
      {
        id: 'cq-reviewed',
        question: 'Was the implementation independently reviewed?',
        requires: 'Review findings (Critical/Important/Minor) and their resolution.',
        missingAction: 'Dispatch a code review with the diff and requirements.',
        keywords: ['review', 'reviewed', 'reviewer', 'findings', 'critical', 'important', 'minor'],
      },
      {
        id: 'cq-maintainable',
        question: 'Is it maintainable — no duplication, no unnecessary abstraction?',
        requires: 'A Ponytail/review pass over the final diff.',
        missingAction: 'Run the complexity pass on the diff; remove what cannot be justified.',
        keywords: ['maintainable', 'duplication', 'dry', 'abstraction', 'clean', 'readable'],
      },
    ],
  },
  {
    id: 'regression',
    label: 'Regression',
    principle: 'Existing functionality must keep working.',
    items: [
      {
        id: 'reg-existing',
        question: 'Does existing functionality still work?',
        requires: 'A green full-suite run plus browser smoke of key existing flows.',
        missingAction: 'Run the whole suite + smoke existing workflows now.',
        keywords: ['regression', 'existing', 'still works', 'suite green', 'smoke'],
      },
      {
        id: 'reg-tests',
        question: 'Were regression tests added when appropriate?',
        requires: 'Tests pinning previously-broken or at-risk behavior.',
        missingAction: 'Add regression tests for at-risk paths; prove them red-green.',
        keywords: ['regression test', 'pinned', 'guard', 'at-risk'],
      },
    ],
  },
  {
    id: 'completion',
    label: 'Completion',
    principle: 'Evidence for claims; honesty about limits.',
    items: [
      {
        id: 'comp-evidence',
        question: 'Is every important claim backed by evidence?',
        requires: 'An evidence ledger where each claim has status verified/failed (not «unverified»).',
        missingAction: 'Convert every unverified claim into fresh evidence, or mark it «not verified».',
        keywords: ['evidence', 'claim', 'verified', 'proof', 'ledger'],
      },
      {
        id: 'comp-limitations',
        question: 'Are remaining limitations explicitly stated?',
        requires: 'A written list of known limitations and blockers.',
        missingAction: 'Write the limitations section — what is NOT verified or complete.',
        keywords: ['limitation', 'limitations', 'known issues', 'blocker', 'not verified', 'incomplete'],
      },
    ],
  },
];

export const QUALITY_GATE_MAP: Record<string, QualityGateCategory> = QUALITY_GATE.reduce(
  (acc, c) => {
    acc[c.id] = c;
    return acc;
  },
  {} as Record<string, QualityGateCategory>
);

export const QUALITY_GATE_ITEM_MAP: Record<string, { category: string; question: string }> =
  QUALITY_GATE.reduce(
    (acc, c) => {
      for (const item of c.items) {
        acc[item.id] = { category: c.label, question: item.question };
      }
      return acc;
    },
    {} as Record<string, { category: string; question: string }>
  );

function evidenceMatchesItem(evidence: EvidenceEntry, keywords: string[]): boolean {
  if (evidence.gateItemIds && evidence.gateItemIds.length > 0) {
    // Direct tagging wins — keywords are the fallback.
    return false; // handled by the direct path in evaluateGate
  }
  const text = evidence.claim.toLowerCase();
  return keywords.some((k) => text.includes(k));
}

export function evaluateGate(evidence: EvidenceEntry[]): GateResult {
  const categories: GateCategoryResult[] = QUALITY_GATE.map((category) => {
    const items: GateItemResult[] = category.items.map((item) => {
      // Directly tagged evidence
      const tagged = evidence.filter(
        (e) => e.gateItemIds?.includes(item.id)
      );
      // Keyword-matched evidence
      const keywordMatched = evidence.filter(
        (e) => (!e.gateItemIds || e.gateItemIds.length === 0) && evidenceMatchesItem(e, item.keywords)
      );
      const matched = [...tagged, ...keywordMatched];

      if (matched.length === 0) {
        return {
          item,
          verdict: 'unknown' as GateVerdict,
          note: 'No evidence recorded for this item.',
          missingAction: item.missingAction,
        };
      }
      if (matched.some((e) => e.status === 'failed')) {
        return {
          item,
          verdict: 'fail' as GateVerdict,
          note: `Evidence against: «${matched.find((e) => e.status === 'failed')!.claim}»`,
          missingAction: item.missingAction,
        };
      }
      if (matched.every((e) => e.status === 'verified')) {
        return {
          item,
          verdict: 'pass' as GateVerdict,
          note: `Verified by «${matched[matched.length - 1].claim}»`,
        };
      }
      return {
        item,
        verdict: 'unknown' as GateVerdict,
        note: `Claim exists but unverified: «${matched.find((e) => e.status === 'unverified')!.claim}»`,
        missingAction: 'Run the proof command fresh and record the result.',
      };
    });

    const verdict: GateVerdict = items.some((i) => i.verdict === 'fail')
      ? 'fail'
      : items.every((i) => i.verdict === 'pass')
        ? 'pass'
        : 'unknown';

    return { category, verdict, items };
  });

  const allItems = categories.flatMap((c) => c.items);
  const passCount = allItems.filter((i) => i.verdict === 'pass').length;
  const failCount = allItems.filter((i) => i.verdict === 'fail').length;
  const unknownCount = allItems.filter((i) => i.verdict === 'unknown').length;
  const overall: GateVerdict =
    failCount > 0 ? 'fail' : unknownCount > 0 ? 'unknown' : 'pass';

  const summary =
    overall === 'pass'
      ? 'Quality gate PASSED — every item has verified evidence. Completion can be claimed with the evidence report.'
      : overall === 'fail'
        ? `Quality gate FAILED — ${failCount} item(s) have failing evidence. Fix before completion.`
        : `Quality gate INCOMPLETE — ${unknownCount} item(s) lack evidence. «Unknown» is not «pass»: produce evidence or state «not verified» explicitly.`;

  return { categories, overall, passCount, failCount, unknownCount, summary };
}

export function gateMissingActions(result: GateResult): string[] {
  return result.categories
    .flatMap((c) => c.items)
    .filter((i) => i.verdict !== 'pass' && i.missingAction)
    .map((i) => `[${i.item.id}] ${i.missingAction}`);
}
