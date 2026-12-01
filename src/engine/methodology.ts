/**
 * Maestro Engine — Methodology data (Master Instructions, structured).
 *
 * The distilled doctrine that the orchestrator reasons with: decision
 * priorities, tool complementarity, reusability rules, the master operating
 * principle and the final questions.
 */

export const DECISION_PRIORITIES: string[] = [
  'Use the tool with the strongest relevant capability.',
  'Combine tools when their information is complementary.',
  'Do not repeat the same investigation unnecessarily.',
  'Prefer evidence over assumptions.',
  'Prefer understanding before modification.',
  'Prefer root-cause analysis over symptom patching.',
  'Prefer tests and real verification over claims.',
  'Prefer simple solutions over unnecessary complexity.',
  'Preserve existing functionality unless intentionally changing it.',
  'Reuse tools whenever their capabilities remain relevant.',
];

export const COMPLEMENTARITY: { area: string; capabilities: string[]; note: string }[] = [
  { area: 'Product understanding', capabilities: ['rea', 'scrapling', 'taste'], note: 'Products + public web evidence + visual references.' },
  { area: 'Requirements clarification', capabilities: ['rea', 'superpowers:brainstorming', 'domain research'], note: 'Reverse-engineer the problem space, then brainstorm.' },
  { area: 'Codebase understanding', capabilities: ['understand-anything', 'graphify', 'context7'], note: 'Semantics + structure + verified docs.' },
  { area: 'Architecture', capabilities: ['build-your-own-x', 'karpathy', 'understand-anything', 'graphify', 'context7', 'ponytail'], note: 'Mechanisms + philosophy + code reality + complexity control.' },
  { area: 'Planning', capabilities: ['superpowers:brainstorming', 'superpowers:writing-plans', 'understand-anything', 'context7'], note: 'Clarify, then plan against code reality and facts.' },
  { area: 'Frontend', capabilities: ['taste', 'hallmark', 'impeccable', 'rea', 'playwright'], note: 'Direction + identity + refinement + references + real verification.' },
  { area: 'Implementation', capabilities: ['superpowers:tdd', 'gstack', 'context7', 'understand-anything', 'ponytail'], note: 'Discipline + execution + facts + grounding + complexity control.' },
  { area: 'Subagent execution', capabilities: ['superpowers:subagent-driven-development', 'gstack', 'specialists'], note: 'Plans establish discipline; subagents execute slices.' },
  { area: 'Debugging', capabilities: ['superpowers:systematic-debugging', 'understand-anything', 'graphify', 'context7', 'playwright'], note: 'Root cause through code, structure, docs and real behavior.' },
  { area: 'Code review', capabilities: ['superpowers:requesting-code-review', 'understand-anything', 'specialists'], note: 'Independent eyes grounded in code understanding.' },
  { area: 'Security', capabilities: ['cloudflare-security-audit', 'understand-anything', 'context7', 'playwright'], note: 'Audit + investigate + verify in the real app.' },
  { area: 'Verification', capabilities: ['superpowers:verification-before-completion', 'playwright', 'tests', 'audits'], note: 'Fresh evidence from every angle that matters.' },
  { area: 'Continuous refinement', capabilities: ['craft-anything', 'whatever fits the problem'], note: 'The loop routes each discovered issue to the right capability.' },
];

export const REUSABILITY_RULES: string[] = [
  'There is no rule that a tool may only be used once.',
  'There is no rule that a tool must have only one responsibility.',
  'A tool may be used multiple times, at multiple stages, in parallel or sequentially.',
  'Tools may enter or re-enter the loop whenever their capabilities are useful.',
  'The correct question is «which tool\u2019s capabilities can improve this decision right now?» — not «which stage am I in?»',
];

export const MASTER_OPERATING_PRINCIPLE = `The system operates as a flexible network of complementary capabilities:

Research ↔ Understand ↔ Clarify ↔ Plan ↔ Design ↔ Build ↔ Test ↔ Audit ↔ Review ↔ Refine

Craft Anything provides the continuous Study → Build → Check → Refine loop.
Superpowers provides disciplined workflows (Brainstorm → Plan → TDD → Implement → Review → Verify → Finish) when applicable.
gstack provides specialized subagent execution when useful.

These systems are complementary, never mutually exclusive pipelines.
There is no fixed one-time ordering. No one-tool-one-job restriction.
No requirement to use every tool on every task.
The objective: the right combination of capabilities at the right moment, with minimal redundant work.`;

export const FINAL_QUESTIONS: string[] = [
  'Does this solve the user\u2019s actual problem?',
  'Is the solution technically sound?',
  'Is it as simple as reasonably possible?',
  'Are we avoiding unnecessary complexity?',
  'Are we doing enough research?',
  'Is the user experience intuitive?',
  'Is the frontend polished?',
  'Does it work in real usage?',
  'Is it secure?',
  'Is it maintainable?',
  'Have we actually verified it?',
  'Have we investigated the root cause rather than patched the symptom?',
  'Have we used the available capabilities that materially improve the result?',
];

export const EVIDENCE_REPORT_SECTIONS: { id: string; label: string; description: string }[] = [
  { id: 'implemented', label: 'Implemented', description: 'What was built.' },
  { id: 'verified', label: 'Verified', description: 'What was actually tested.' },
  { id: 'test-results', label: 'Test Results', description: 'What passed and failed.' },
  { id: 'security', label: 'Security', description: 'What was audited.' },
  { id: 'ux', label: 'UX', description: 'What was tested from the user\u2019s perspective.' },
  { id: 'code-review', label: 'Code Review', description: 'What was reviewed and what findings were addressed.' },
  { id: 'limitations', label: 'Known Limitations', description: 'What remains incomplete.' },
  { id: 'blockers', label: 'Blockers', description: 'What prevents full verification.' },
];

export const OPERATING_PRINCIPLES: { title: string; detail: string }[] = [
  {
    title: 'Not a pipeline — a network',
    detail:
      'No rigid workflow is hard-coded. Tools enter and re-enter whenever their capabilities improve the current decision. The engine asks «what is useful right now?», never «which stage am I in?».',
  },
  {
    title: 'Evidence over assumptions',
    detail:
      'Every recommendation is explainable; every completion claim needs fresh evidence. «Unknown» is never «pass». Verified documentation beats memory; real browser behavior beats inspection.',
  },
  {
    title: 'Context flows between tools',
    detail:
      'Findings, decisions, questions and blockers live in a shared context. Later steps inherit earlier evidence — and open questions change what the engine recommends next.',
  },
  {
    title: 'Discipline where it counts',
    detail:
      'Superpowers workflows (brainstorming → plans → TDD → review → verification) are applied exactly when their triggers fire — with their iron laws intact, not watered down.',
  },
  {
    title: 'Minimum unnecessary complexity',
    detail:
      'Ponytail guards against over-engineering without ever becoming a «write as little code as possible» rule. Necessary complexity is defended; unnecessary complexity is removed.',
  },
];
