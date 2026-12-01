/**
 * Maestro Engine — Capability Registry.
 *
 * All 16 capabilities from the Master Software Development Instructions.
 * Signals drive relevance scoring; complements drive the network effect;
 * stage/intent affinities anchor the decision engine.
 */
import type { Capability, CapabilityCategory, CapabilityId } from './types';

export const CAPABILITY_CATEGORIES: { id: CapabilityCategory; label: string; description: string }[] = [
  { id: 'knowledge', label: 'Knowledge', description: 'Understand how the technology actually works, from verified sources.' },
  { id: 'research', label: 'Research', description: 'Investigate products, markets, competitors and the public web.' },
  { id: 'understanding', label: 'Understanding', description: 'Build an evidence-based model of the codebase and its structure.' },
  { id: 'design', label: 'Design', description: 'Visual direction, distinctiveness and frontend refinement.' },
  { id: 'discipline', label: 'Discipline', description: 'Methodology, complexity control and engineering judgment.' },
  { id: 'execution', label: 'Execution', description: 'Implementation muscle: planning, TDD, subagents.' },
  { id: 'verification', label: 'Verification', description: 'Prove real behavior with real tests, in a real browser.' },
  { id: 'audit', label: 'Audit', description: 'Security analysis and hardening.' },
  { id: 'orchestration', label: 'Orchestration', description: 'The loop that coordinates every other capability.' },
];

export const CAPABILITIES: Capability[] = [
  {
    id: 'build-your-own-x',
    name: 'Build Your Own X',
    tagline: 'Foundational engineering — know the machine you operate.',
    category: 'knowledge',
    icon: 'Boxes',
    description:
      'Step-by-step understanding of underlying technologies: core concepts, internal mechanisms, implementation logic, architecture, trade-offs and limitations — before and while building on top of them.',
    whenToUse: [
      'Before building on a technology you have not implemented or dissected before',
      'When choosing between technologies and trade-offs matter',
      'When debugging at the boundary of a framework or runtime',
      'When a decision depends on internal mechanics (rendering, scheduling, caching, protocols)',
      'When evaluating whether a limitation is fundamental or incidental',
    ],
    signals: [
      'how does', 'internals', 'under the hood', 'from scratch', 'build your own',
      'trade-off', 'tradeoffs', 'architecture of', 'deep dive', 'mechanism',
      'protocol', 'runtime', 'compiler', 'engine',
    ],
    complements: ['karpathy', 'context7', 'understand-anything', 'graphify'],
    superpowersSkills: ['brainstorming', 'writing-plans'],
    stageAffinity: { research: 0.9, understand: 0.55, plan: 0.6, design: 0.3, build: 0.35 },
    intentAffinity: { 'greenfield-feature': 0.6, investigation: 0.7, migration: 0.7, performance: 0.6, 'design-overhaul': 0.2 },
    usage:
      'Pick the 1-3 mechanisms the task actually depends on and study them end-to-end. Record the trade-offs and limitations as findings before making architectural commitments.',
    guardRail: 'Study the mechanism before relying on it — assumptions about internals are not knowledge.',
  },
  {
    id: 'karpathy',
    name: 'Karpathy Skills',
    tagline: 'Simplicity, clear reasoning, incremental development.',
    category: 'discipline',
    icon: 'Compass',
    description:
      'Engineering philosophy: the simplest solution that reliably satisfies the actual requirements. Incremental development, early validation, minimal unnecessary abstraction, understandable systems, no premature optimization.',
    whenToUse: [
      'When an approach feels over-engineered or speculative',
      'Before introducing a new abstraction layer',
      'When deciding build order (smallest testable increment first)',
      'When validating assumptions early beats designing for every case',
      'Whenever architecture is being evaluated',
    ],
    signals: [
      'simple', 'simplicity', 'over-engineered', 'overengineering', 'abstraction',
      'incremental', 'mvp', 'yagni', 'premature', 'clean architecture', 'minimal',
      'refactor', 'simplify',
    ],
    complements: ['build-your-own-x', 'ponytail', 'superpowers', 'craft-anything'],
    superpowersSkills: ['brainstorming', 'writing-plans'],
    stageAffinity: { research: 0.3, understand: 0.3, clarify: 0.5, plan: 0.7, build: 0.5, review: 0.5 },
    intentAffinity: { 'greenfield-feature': 0.6, refactor: 0.7, performance: 0.4, investigation: 0.3, 'design-overhaul': 0.3 },
    usage:
      'Apply as a filter on every design decision: can this be simpler and still satisfy the real requirement? Validate the riskiest assumption with the smallest possible increment first.',
    guardRail: 'Simplicity is not avoiding necessary work — it is the simplest solution that reliably satisfies the actual requirements.',
  },
  {
    id: 'rea',
    name: 'REA',
    tagline: 'Product research & reverse engineering.',
    category: 'research',
    icon: 'Telescope',
    description:
      'Reverse-engineer existing products: features, user journeys, workflows, information architecture, behaviour, UX patterns, strengths, weaknesses, edge cases and missing functionality — to understand the problem and improve, never to blindly copy.',
    whenToUse: [
      'When building something a market already solves (how do others handle this journey?)',
      'When a UX workflow needs validation against real products',
      'When scoping a feature and hunting edge cases others already hit',
      'When competitive positioning or differentiation matters',
      'When a product decision is ambiguous and evidence beats opinion',
    ],
    signals: [
      'product', 'user journey', 'user flow', 'competitor', 'competitive', 'best practices',
      'how do other', 'reference app', 'ux pattern', 'workflow', 'onboarding',
      'feature set', 'market', 'reverse engineer',
    ],
    complements: ['scrapling', 'taste', 'superpowers', 'hallmark', 'build-your-own-x'],
    superpowersSkills: ['brainstorming'],
    stageAffinity: { research: 0.9, clarify: 0.6, design: 0.5, refine: 0.3 },
    intentAffinity: { 'greenfield-feature': 0.7, 'design-overhaul': 0.7, investigation: 0.4, documentation: 0.2 },
    usage:
      'Enumerate the 2-4 best reference products, walk their journeys step by step, and record strengths/weaknesses/edge cases. Convert findings into requirements and differentiators — never into a copy plan.',
    guardRail: 'Do not blindly copy existing products — reverse-engineer to understand and improve.',
  },
  {
    id: 'scrapling',
    name: 'Scrapling',
    tagline: 'Web research & structured data collection.',
    category: 'research',
    icon: 'Globe',
    description:
      'Structured website research and scraping for public information: product references, examples, technical information, pricing, docs, changelogs — usable at any development stage, not just kickoff.',
    whenToUse: [
      'When public web pages hold the answer (pricing pages, docs, status pages, changelogs)',
      'When collecting reference data or examples for a design or implementation',
      'During debugging when a vendor page or forum describes the exact behavior',
      'When competitive research needs real data, not memory',
    ],
    signals: [
      'scrape', 'scraping', 'website research', 'public data', 'pricing', 'changelog',
      'crawl', 'web research', 'forum', 'stack overflow', 'gather data', 'collect',
      'harvest',
    ],
    complements: ['rea', 'context7', 'taste'],
    superpowersSkills: [],
    stageAffinity: { research: 0.85, understand: 0.3 },
    intentAffinity: { 'greenfield-feature': 0.4, investigation: 0.5, 'design-overhaul': 0.3, 'security-hardening': 0.2 },
    usage:
      'Scope exactly which pages/fields answer which question, fetch them, and turn raw HTML into findings tied to the question that motivated the scrape. Cite the source URL in every finding.',
    guardRail: 'Scrape for evidence, not volume — every scraped data point must serve a recorded question.',
  },
  {
    id: 'taste',
    name: 'Taste',
    tagline: 'Design research — direction, typography, motion.',
    category: 'design',
    icon: 'Palette',
    description:
      'Visual and interaction research: direction, layout, typography, spacing, colour, components, visual hierarchy, motion, interaction patterns, design references and design systems. Used whenever design decisions need investigation or reconsideration — not only at kickoff.',
    whenToUse: [
      'Before committing a visual direction or design system choice',
      'When a UI feels off but the reason is unclear',
      'When typography/spacing/colour decisions need grounding in references',
      'When reconsidering a design decision after feedback or findings',
    ],
    signals: [
      'design', 'visual', 'typography', 'font', 'color', 'colour', 'palette',
      'layout', 'spacing', 'motion', 'animation', 'design system', 'visual hierarchy',
      'aesthetic', 'look and feel', 'style',
    ],
    complements: ['hallmark', 'impeccable', 'rea', 'craft-anything', 'playwright'],
    superpowersSkills: [],
    stageAffinity: { research: 0.5, design: 0.95, refine: 0.7, review: 0.3 },
    intentAffinity: { 'design-overhaul': 0.9, 'greenfield-feature': 0.5, documentation: 0.2, refactor: 0.2 },
    usage:
      'Assemble a small, opinionated reference set (3-5 exemplars) and extract concrete decisions: type scale, spacing rhythm, colour roles, motion vocabulary. Record them as design tokens and rationale.',
    guardRail: 'Taste is research, not decoration — every visual decision carries a recorded reason.',
  },
  {
    id: 'understand-anything',
    name: 'Understand Anything',
    tagline: 'Semantic codebase understanding — the primary source.',
    category: 'understanding',
    icon: 'Brain',
    description:
      'Deep repository understanding: initial onboarding, architecture investigation, feature implementation recon, debugging context, refactoring safety, dependency investigation, change-impact analysis and regression investigation. A major source of semantic understanding — used repeatedly, at every stage.',
    whenToUse: [
      'Before making significant changes to unfamiliar code — understand it first',
      'Before implementing a feature inside an existing module',
      'When debugging behavior whose origin is unknown',
      'When assessing the blast radius of a refactor',
      'When investigating a regression',
    ],
    signals: [
      'codebase', 'repository', 'repo', 'unfamiliar code', 'legacy', 'how does this code',
      'where is', 'architecture', 'impact', 'blast radius', 'module', 'entry point',
      'trace', 'flow through', 'caller', 'dependency',
    ],
    complements: ['graphify', 'context7', 'superpowers', 'playwright', 'cloudflare-security-audit'],
    superpowersSkills: ['systematic-debugging', 'brainstorming', 'writing-plans'],
    stageAffinity: { research: 0.4, understand: 0.95, clarify: 0.5, plan: 0.6, build: 0.5, test: 0.4, review: 0.6, refine: 0.4 },
    intentAffinity: { bugfix: 0.85, refactor: 0.9, 'greenfield-feature': 0.5, migration: 0.8, performance: 0.7, 'review-verification': 0.6, investigation: 0.85, 'security-hardening': 0.6 },
    usage:
      'Ask one precise question at a time ("where does X enter the system?", "who calls Y?", "what breaks if Z changes?"), follow the evidence, and record the answer as a finding before acting on it.',
    guardRail: '«Understand it first» — never make significant changes to code you have not understood.',
  },
  {
    id: 'graphify',
    name: 'Graphify',
    tagline: 'Structure & dependency graphs.',
    category: 'understanding',
    icon: 'Network',
    description:
      'Structural and dependency understanding: repository structure, dependency relationships, component and module relationships, architecture visualization, change-impact analysis, debugging and refactoring support. Combines with Understand Anything whenever the union gives a better picture.',
    whenToUse: [
      'When "how is this organized?" needs a map, not a paragraph',
      'When assessing what a dependency change affects',
      'Before a refactor with unknown coupling',
      'When visualizing architecture for decisions or documentation',
    ],
    signals: [
      'dependency', 'dependencies', 'coupling', 'structure', 'graph', 'diagram',
      'relationship', 'import', 'module graph', 'architecture map', 'visualize',
      'circular', 'layer',
    ],
    complements: ['understand-anything', 'context7', 'karpathy', 'ponytail'],
    superpowersSkills: ['writing-plans', 'systematic-debugging'],
    stageAffinity: { research: 0.3, understand: 0.85, plan: 0.5, review: 0.4, refine: 0.5 },
    intentAffinity: { refactor: 0.8, bugfix: 0.5, migration: 0.7, investigation: 0.7, performance: 0.5, 'greenfield-feature': 0.4 },
    usage:
      'Generate the dependency/module graph around the change site, highlight the paths that the task touches, and record the structural facts (cycles, layers, hotspots) that constrain the solution.',
    guardRail: 'The graph serves the decision — map the neighborhood you need, not the whole world.',
  },
  {
    id: 'context7',
    name: 'Context7',
    tagline: 'Verified technical documentation, on demand.',
    category: 'knowledge',
    icon: 'BookOpen',
    description:
      'Accurate, version-specific technical documentation for APIs, frameworks and libraries: usage, configuration, integration and behavior. Prefer verified documentation over assumptions — during planning, implementation, debugging and verification.',
    whenToUse: [
      'Before using an API you cannot recite confidently',
      'When behavior differs between versions of a library',
      'When configuration/integration details decide correctness',
      'During debugging, to separate "documented behavior" from "my assumption"',
    ],
    signals: [
      'api', 'documentation', 'docs', 'library', 'framework', 'sdk', 'config',
      'configuration', 'version', 'upgrade', 'deprecat', 'parameter', 'endpoint',
      'method signature', 'hook',
    ],
    complements: ['build-your-own-x', 'understand-anything', 'superpowers', 'cloudflare-security-audit'],
    superpowersSkills: ['test-driven-development', 'systematic-debugging', 'writing-plans'],
    stageAffinity: { research: 0.7, understand: 0.5, plan: 0.6, build: 0.7, test: 0.4, refine: 0.4 },
    intentAffinity: { 'greenfield-feature': 0.7, bugfix: 0.6, migration: 0.9, performance: 0.5, 'review-verification': 0.4 },
    usage:
      'For every API decision, pull the current documented signature and behavior for the exact version in use, and cite it in the finding. If docs and code disagree, trust the code and record the discrepancy.',
    guardRail: 'Prefer verified technical documentation over assumptions — always.',
  },
  {
    id: 'ponytail',
    name: 'Ponytail',
    tagline: 'Complexity control — minimum unnecessary complexity, not minimum code.',
    category: 'discipline',
    icon: 'Scissors',
    description:
      'The complexity-control mechanism: prefer reusing existing functionality, appropriate existing dependencies, native capabilities, simple implementations and reusable components; avoid unnecessary abstractions. Must never become a "write as little code as possible" rule.',
    whenToUse: [
      'When an implementation is becoming complicated — audit what is unnecessary',
      'Before adding a dependency, abstraction or wrapper',
      'During review, to flag complexity without justification',
      'Before deleting complexity that is actually necessary',
    ],
    signals: [
      'complex', 'complexity', 'complicated', 'simplify', 'too much', 'abstraction',
      'reuse', 'duplicate', 'duplication', 'wrapper', 'unnecessary', 'overkill',
      'tech debt',
    ],
    complements: ['karpathy', 'understand-anything', 'graphify', 'superpowers'],
    superpowersSkills: ['receiving-code-review', 'writing-plans'],
    stageAffinity: { plan: 0.6, build: 0.5, review: 0.8, refine: 0.8 },
    intentAffinity: { refactor: 0.8, 'greenfield-feature': 0.4, bugfix: 0.3, performance: 0.4, migration: 0.5 },
    usage:
      'Run a complexity pass: list every abstraction/dependency added, mark each as necessary or removable, replace removable ones with the simplest reliable alternative — and defend complexity that is genuinely required.',
    guardRail: 'Minimum unnecessary complexity, not minimum code. If more code is genuinely required, write it.',
  },
  {
    id: 'superpowers',
    name: 'Superpowers',
    tagline: 'The discipline layer — 11 executable workflows.',
    category: 'discipline',
    icon: 'Zap',
    description:
      'Disciplined software development methodology: brainstorming, writing-plans, git worktrees, TDD, subagent-driven development, executing-plans, systematic-debugging, requesting/receiving code review, verification-before-completion and finishing-a-development-branch. Complements the knowledge tools — never replaces them.',
    whenToUse: [
      'Ambiguous feature → brainstorming (before any creative work)',
      'Approved feature → writing-plans',
      'Multi-task implementation → subagent-driven-development',
      'New behavior → test-driven-development (RED → GREEN → REFACTOR)',
      'Unexpected failure → systematic-debugging',
      'Before claiming completion → verification-before-completion',
      'Finished branch → finishing-a-development-branch',
    ],
    signals: [
      'plan', 'tdd', 'test', 'testing', 'debug', 'bug', 'review', 'verify',
      'verification', 'brainstorm', 'requirements', 'ambiguous', 'merge', 'branch',
      'worktree', 'subagent', 'methodology', 'workflow', 'discipline', 'complete',
    ],
    complements: ['craft-anything', 'gstack', 'understand-anything', 'context7', 'playwright'],
    superpowersSkills: ['brainstorming', 'writing-plans', 'using-git-worktrees', 'test-driven-development', 'subagent-driven-development', 'executing-plans', 'systematic-debugging', 'requesting-code-review', 'receiving-code-review', 'verification-before-completion', 'finishing-a-development-branch'],
    stageAffinity: { research: 0.2, understand: 0.3, clarify: 0.9, plan: 0.95, build: 0.8, test: 0.9, review: 0.95, complete: 0.9 },
    intentAffinity: { 'greenfield-feature': 0.8, bugfix: 0.8, refactor: 0.7, 'review-verification': 0.9, migration: 0.7, documentation: 0.3, 'design-overhaul': 0.5, 'security-hardening': 0.6, performance: 0.6, investigation: 0.3 },
    usage:
      'Ask «which Superpowers capability is useful for the problem I am solving right now?» — then apply that skill exactly, including its iron laws. Use the skills instead of improvising equivalent workflows.',
    guardRail: 'Superpowers is not a rigid pipeline — no task requires every skill, but the skill you invoke is followed fully.',
  },
  {
    id: 'gstack',
    name: 'gstack',
    tagline: 'Specialized subagent execution.',
    category: 'execution',
    icon: 'Users',
    description:
      'Subagent orchestration for research, architecture, codebase investigation, backend/frontend implementation, UX evaluation, security, testing, review and debugging. Subagents get clear objectives, share findings, respect requirements, understand code before modifying it, and verify their work.',
    whenToUse: [
      'When tasks are independent enough to parallelize cleanly',
      'When a specialist lens (security, UX, review) improves a step',
      'When a large plan benefits from fresh-context implementers per task',
      'When investigation breadth beats a single thread of reasoning',
    ],
    signals: [
      'parallel', 'subagent', 'agent', 'delegate', 'specialist', 'multiple tasks',
      'large task', 'scale', 'fresh context', 'isolate', 'background task',
    ],
    complements: ['superpowers', 'understand-anything', 'craft-anything'],
    superpowersSkills: ['subagent-driven-development', 'requesting-code-review'],
    stageAffinity: { research: 0.5, understand: 0.5, plan: 0.6, build: 0.8, test: 0.5, review: 0.5 },
    intentAffinity: { 'greenfield-feature': 0.7, refactor: 0.5, 'security-hardening': 0.5, bugfix: 0.3, performance: 0.4, investigation: 0.6 },
    usage:
      'Split work into objectives a single agent can complete and verify. Give each subagent: the objective, relevant findings so far, the constraints, and the requirement to report uncertainty. Never force a task into a subagent without value.',
    guardRail: 'Subagents must understand existing code before modifying it, and must verify their own work.',
  },
  {
    id: 'hallmark',
    name: 'Hallmark',
    tagline: 'Distinctive design — kill the generic AI look.',
    category: 'design',
    icon: 'Sparkles',
    description:
      'Design quality enforcement: identify and fix generic UI patterns, unintentional AI-generated design tells, visual inconsistency, weak hierarchy, poor composition, lack of identity and unpolished interfaces. Usable during design exploration, implementation, review, refinement and regression checks.',
    whenToUse: [
      'When a UI could be anyone\u2019s — no design identity',
      'During review, to catch generic/AI-ish patterns',
      'When visual inconsistency creeps across a surface',
      'When polish is the difference between fine and satisfying',
    ],
    signals: [
      'generic', 'ai design', 'template', 'boring', 'polish', 'distinctive',
      'identity', 'personality', 'inconsistent', 'uniform', 'cookie cutter',
      'default style',
    ],
    complements: ['taste', 'impeccable', 'playwright', 'craft-anything'],
    superpowersSkills: [],
    stageAffinity: { design: 0.85, build: 0.4, review: 0.6, refine: 0.85 },
    intentAffinity: { 'design-overhaul': 0.9, 'greenfield-feature': 0.5, bugfix: 0.2, documentation: 0.3 },
    usage:
      'Audit the surface against a checklist: does each screen have an intentional idea? Where is the signature moment? Which choices are default rather than decided? Fix the weakest 3 — keep usability intact.',
    guardRail: 'Distinctive without sacrificing usability — never break clarity for character.',
  },
  {
    id: 'impeccable',
    name: 'Impeccable',
    tagline: 'Frontend refinement — states, feedback, a11y.',
    category: 'execution',
    icon: 'Gem',
    description:
      'Frontend implementation quality: UI refinement, layout, interaction quality, responsive behavior, visual hierarchy, component quality, accessibility, loading/empty/error states, feedback and polish. Applied repeatedly, not as a single final stage.',
    whenToUse: [
      'While building any user-facing surface',
      'When states (loading/empty/error/success) are incomplete',
      'When responsive or accessibility behavior needs work',
      'During refinement loops after checks surface UX issues',
    ],
    signals: [
      'ui', 'ux', 'state', 'states', 'loading', 'empty state', 'error state',
      'feedback', 'responsive', 'accessibility', 'a11y', 'keyboard', 'screen reader',
      'interaction', 'hover', 'focus', 'transition',
    ],
    complements: ['hallmark', 'taste', 'playwright', 'craft-anything'],
    superpowersSkills: ['verification-before-completion'],
    stageAffinity: { design: 0.6, build: 0.7, test: 0.5, review: 0.6, refine: 0.95 },
    intentAffinity: { 'design-overhaul': 0.8, 'greenfield-feature': 0.6, bugfix: 0.3, documentation: 0.2, refactor: 0.3 },
    usage:
      'Walk every interactive surface through its full state matrix (loading/empty/success/error × viewport sizes × keyboard). Fix interaction quality issues in place; record what was verified.',
    guardRail: 'Frontend refinement is not a final stage — re-enter whenever a check touches the UI.',
  },
  {
    id: 'craft-anything',
    name: 'Craft Anything',
    tagline: 'The central loop: Study → Build → Check → Refine.',
    category: 'orchestration',
    icon: 'Repeat',
    description:
      'The continuous iterative development loop that coordinates findings from every other capability. Study investigates (BYOX, Karpathy, REA, Scrapling, Taste, Understand Anything, Graphify, Context7, brainstorming, Hallmark). Build implements (planning, TDD, gstack, Context7, Ponytail). Check evaluates (Playwright, verification, review, Hallmark, Impeccable, security audit). Refine fixes with the right tool — then checks again.',
    whenToUse: [
      'Whenever a task is more than a trivial change — run the loop',
      'When findings from one phase should steer the next',
      'When "check" surfaces issues that need the right specialist for the fix',
    ],
    signals: [
      'iterate', 'iteration', 'refine', 'polish', 'quality', 'end to end',
      'whole feature', 'ship', 'loop', 'improve', 'craft',
    ],
    complements: ['superpowers', 'gstack', 'taste', 'hallmark', 'impeccable', 'playwright', 'understand-anything', 'context7', 'ponytail', 'karpathy', 'build-your-own-x', 'rea', 'scrapling', 'graphify', 'cloudflare-security-audit'],
    superpowersSkills: ['brainstorming', 'writing-plans', 'test-driven-development', 'systematic-debugging', 'requesting-code-review', 'verification-before-completion'],
    stageAffinity: { research: 0.6, understand: 0.6, clarify: 0.6, plan: 0.6, design: 0.6, build: 0.6, test: 0.6, audit: 0.6, review: 0.6, refine: 0.8 },
    intentAffinity: { 'greenfield-feature': 0.7, 'design-overhaul': 0.7, bugfix: 0.5, refactor: 0.5, documentation: 0.3, performance: 0.5, migration: 0.5, 'security-hardening': 0.4, 'review-verification': 0.4, investigation: 0.3 },
    usage:
      'Enter the loop at Study, let each phase consume the previous phase\u2019s findings, and exit only when acceptance criteria are verified. Individual tools remain usable independently when the loop is overkill.',
    guardRail: 'The loop never blocks independent tool use — and never skips Check on the way to done.',
  },
  {
    id: 'playwright',
    name: 'Playwright MCP',
    tagline: 'Real browser verification — test what runs.',
    category: 'verification',
    icon: 'MonitorPlay',
    description:
      'Verify the actual running application in a real browser: navigation, forms, buttons, authentication, core workflows, user journeys, loading/empty/error states, responsive behavior and browser quirks. Used during development, after significant changes, while debugging, and for final verification.',
    whenToUse: [
      'Whenever user-facing behavior must be proven, not inferred',
      'After significant changes, to catch regressions in real flows',
      'During debugging, to reproduce exactly what the user sees',
      'For final verification before any completion claim',
    ],
    signals: [
      'e2e', 'browser', 'playwright', 'user journey', 'click', 'navigate',
      'regression test', 'integration test', 'real app', 'verify flow', 'smoke test',
    ],
    complements: ['superpowers', 'impeccable', 'hallmark', 'cloudflare-security-audit', 'understand-anything'],
    superpowersSkills: ['verification-before-completion', 'systematic-debugging'],
    stageAffinity: { understand: 0.2, build: 0.3, test: 0.95, audit: 0.5, review: 0.5, refine: 0.6, complete: 0.7 },
    intentAffinity: { 'greenfield-feature': 0.6, bugfix: 0.7, 'design-overhaul': 0.6, 'review-verification': 0.8, migration: 0.5, 'security-hardening': 0.4, refactor: 0.5, performance: 0.5 },
    usage:
      'Script the core user journeys (happy path + key failure paths), run them against the real app, and record results as evidence. Code inspection, static analysis, unit tests and agent claims are never sufficient substitutes.',
    guardRail: 'Real application behavior must be tested where applicable — never rely only on inspection and claims.',
  },
  {
    id: 'cloudflare-security-audit',
    name: 'Cloudflare Security Audit',
    tagline: 'Security analysis & verification.',
    category: 'audit',
    icon: 'ShieldCheck',
    description:
      'Systematic security investigation: authentication, authorization, input validation, API exposure, secrets, headers, CORS, sessions, data exposure, injection risks, rate limiting, abuse scenarios and infrastructure configuration. Findings feed back into the development loop and are re-verified after fixes.',
    whenToUse: [
      'Before exposing any endpoint, auth flow or user input',
      'When touching authentication, authorization or session handling',
      'When a change affects API surface or data exposure',
      'As a dedicated audit phase before completion of significant work',
    ],
    signals: [
      'security', 'vulnerability', 'auth', 'authentication', 'authorization',
      'injection', 'xss', 'csrf', 'cors', 'secret', 'api key', 'rate limit',
      'sanitize', 'validate input', 'encrypt', 'session', 'exploit', 'headers',
    ],
    complements: ['understand-anything', 'context7', 'playwright', 'superpowers'],
    superpowersSkills: ['verification-before-completion', 'requesting-code-review'],
    stageAffinity: { understand: 0.3, plan: 0.3, build: 0.4, test: 0.5, audit: 0.95, refine: 0.5, complete: 0.6 },
    intentAffinity: { 'security-hardening': 0.95, 'greenfield-feature': 0.5, bugfix: 0.3, 'review-verification': 0.6, migration: 0.4, performance: 0.2 },
    usage:
      'Run the checklist against the actual change surface (auth, input, exposure, secrets, CORS, rate limits, abuse scenarios), classify findings by severity, fix, and re-verify with tests — then record evidence.',
    guardRail: 'Security findings must be verified after fixes — «the error disappeared» is not verification.',
  },
];

export const CAPABILITY_MAP: Record<CapabilityId, Capability> = CAPABILITIES.reduce(
  (acc, cap) => {
    acc[cap.id] = cap;
    return acc;
  },
  {} as Record<CapabilityId, Capability>
);

export function getCapability(id: string): Capability | undefined {
  return CAPABILITY_MAP[id as CapabilityId];
}

export function capabilitiesByCategory(category: CapabilityCategory): Capability[] {
  return CAPABILITIES.filter((c) => c.category === category);
}
