/**
 * Maestro Engine — shared type system.
 *
 * Pure TypeScript, zero runtime dependencies. Used by BOTH:
 *  - the MCP server (mcp-server/src/tools/*)
 *  - the Next.js Mission Control dashboard (src/app/api/*)
 *
 * This is the single source of truth for the orchestration model.
 */

/* ------------------------------------------------------------------ */
/* Capabilities                                                        */
/* ------------------------------------------------------------------ */

export type CapabilityId =
  | 'build-your-own-x'
  | 'karpathy'
  | 'rea'
  | 'scrapling'
  | 'taste'
  | 'understand-anything'
  | 'graphify'
  | 'context7'
  | 'ponytail'
  | 'superpowers'
  | 'gstack'
  | 'hallmark'
  | 'impeccable'
  | 'craft-anything'
  | 'playwright'
  | 'cloudflare-security-audit';

export type CapabilityCategory =
  | 'knowledge'
  | 'research'
  | 'understanding'
  | 'design'
  | 'discipline'
  | 'execution'
  | 'verification'
  | 'audit'
  | 'orchestration';

export interface Capability {
  id: CapabilityId;
  name: string;
  tagline: string;
  category: CapabilityCategory;
  /** Lucide icon name — resolved by the frontend, engine stays framework-free. */
  icon: string;
  description: string;
  /** Concrete situations in which this capability earns its place. */
  whenToUse: string[];
  /** Lowercase keywords & phrases used for relevance scoring. */
  signals: string[];
  /** Other capabilities this one actively works well with. */
  complements: CapabilityId[];
  /** Superpowers skills this capability is known to pair with. */
  superpowersSkills: SuperpowersSkillId[];
  /** Affinity (0-1) per development phase. Partial maps allowed. */
  stageAffinity: Partial<Record<Phase, number>>;
  /** Affinity (0-1) per task intent. */
  intentAffinity: Partial<Record<Intent, number>>;
  /** How to actually engage this capability. */
  usage: string;
  /** From the Master Instructions — the one rule that must never be bent. */
  guardRail: string;
}

/* ------------------------------------------------------------------ */
/* Superpowers                                                         */
/* ------------------------------------------------------------------ */

export type SuperpowersSkillId =
  | 'brainstorming'
  | 'writing-plans'
  | 'using-git-worktrees'
  | 'test-driven-development'
  | 'subagent-driven-development'
  | 'executing-plans'
  | 'systematic-debugging'
  | 'requesting-code-review'
  | 'receiving-code-review'
  | 'verification-before-completion'
  | 'finishing-a-development-branch';

export interface SuperpowersSkill {
  id: SuperpowersSkillId;
  name: string;
  purpose: string;
  /** Situations that should trigger this skill. */
  triggers: string[];
  /** Ordered workflow steps. */
  workflow: string[];
  /** Non-negotiable rules from the skill. */
  ironLaws: string[];
  /** Skills this one hands off to. */
  chains: SuperpowersSkillId[];
  /** Where the output lands. */
  artifact: string;
}

/* ------------------------------------------------------------------ */
/* Phases & workflows                                                  */
/* ------------------------------------------------------------------ */

export type Phase =
  | 'research'
  | 'understand'
  | 'clarify'
  | 'plan'
  | 'design'
  | 'build'
  | 'test'
  | 'audit'
  | 'review'
  | 'refine'
  | 'complete';

export type CraftPhase = 'study' | 'build' | 'check' | 'refine';

export interface PhaseDef {
  id: Phase;
  label: string;
  goal: string;
  entrySignal: string;
  exitSignal: string;
  capabilities: CapabilityId[];
  craftPhase: CraftPhase | null;
}

export interface WorkflowStep {
  phase: Phase;
  goal: string;
  rationale: string;
  optional?: boolean;
  primaryCapabilities: CapabilityId[];
  skills: SuperpowersSkillId[];
}

/* ------------------------------------------------------------------ */
/* Intents                                                             */
/* ------------------------------------------------------------------ */

export type Intent =
  | 'greenfield-feature'
  | 'bugfix'
  | 'refactor'
  | 'investigation'
  | 'design-overhaul'
  | 'security-hardening'
  | 'review-verification'
  | 'performance'
  | 'migration'
  | 'documentation';

export interface IntentScore {
  intent: Intent;
  score: number;
  matchedSignals: string[];
  rationale: string;
}

/* ------------------------------------------------------------------ */
/* Scoring & recommendations                                           */
/* ------------------------------------------------------------------ */

export type FactorType =
  | 'signal'
  | 'phase'
  | 'intent'
  | 'complement'
  | 'history'
  | 'novelty';

export interface Factor {
  type: FactorType;
  weight: number;
  note: string;
}

export type RecommendationRole = 'primary' | 'supporting' | 'background';

export interface CapabilityRecommendation {
  capability: Capability;
  /** 0-100 normalized relevance score. */
  score: number;
  role: RecommendationRole;
  factors: Factor[];
  howToUse: string;
}

/* ------------------------------------------------------------------ */
/* Session context                                                     */
/* ------------------------------------------------------------------ */

export type ContextEntryKind = 'finding' | 'decision' | 'question' | 'blocker' | 'risk';

export interface ContextEntry {
  id: string;
  kind: ContextEntryKind;
  capability?: CapabilityId;
  content: string;
  phase: Phase;
  timestamp: number;
}

export type EvidenceStatus = 'verified' | 'unverified' | 'failed';

export interface EvidenceEntry {
  id: string;
  claim: string;
  status: EvidenceStatus;
  detail?: string;
  gateItemIds?: string[];
  timestamp: number;
}

export interface UsageEntry {
  capability: CapabilityId;
  phase: Phase;
  timestamp: number;
  /** Was the investigation completed or is it still open? */
  resolved: boolean;
}

export interface SessionState {
  task: string;
  intent?: Intent;
  phase: Phase;
  craftPhase: CraftPhase;
  workflow: WorkflowStep[];
  entries: ContextEntry[];
  evidence: EvidenceEntry[];
  history: UsageEntry[];
}

/* ------------------------------------------------------------------ */
/* Actions & plans                                                     */
/* ------------------------------------------------------------------ */

export interface NextAction {
  id: string;
  phase: Phase;
  action: string;
  detail: string;
  capabilityIds: CapabilityId[];
  skillIds: SuperpowersSkillId[];
  rationale: string;
  alternatives: string[];
}

export interface OrchestrationPlan {
  task: string;
  summary: string;
  intent: Intent;
  intentLabel: string;
  intentScores: IntentScore[];
  /** 0-1 confidence in the intent classification. */
  confidence: number;
  complexity: 'small' | 'medium' | 'large';
  workflow: WorkflowStep[];
  capabilities: CapabilityRecommendation[];
  skills: { skill: SuperpowersSkill; trigger: string }[];
  firstActions: NextAction[];
  acceptanceCriteria: string[];
  risks: string[];
  openQuestions: string[];
}

/* ------------------------------------------------------------------ */
/* Quality gate                                                        */
/* ------------------------------------------------------------------ */

export type GateVerdict = 'pass' | 'fail' | 'unknown';

export interface QualityGateItem {
  id: string;
  question: string;
  /** What kind of evidence satisfies this item. */
  requires: string;
  missingAction: string;
  /** Keywords used to associate free-form evidence with this item. */
  keywords: string[];
}

export interface QualityGateCategory {
  id: string;
  label: string;
  principle: string;
  items: QualityGateItem[];
}

export interface GateItemResult {
  item: QualityGateItem;
  verdict: GateVerdict;
  note: string;
  missingAction?: string;
}

export interface GateCategoryResult {
  category: QualityGateCategory;
  verdict: GateVerdict;
  items: GateItemResult[];
}

export interface GateResult {
  categories: GateCategoryResult[];
  overall: GateVerdict;
  passCount: number;
  failCount: number;
  unknownCount: number;
  summary: string;
}

/* ------------------------------------------------------------------ */
/* Craft loop                                                          */
/* ------------------------------------------------------------------ */

export interface CraftPhaseDef {
  id: CraftPhase;
  label: string;
  goal: string;
  capabilityIds: CapabilityId[];
  checklist: string[];
  exitCriteria: string;
  guidance: string;
}

/* ------------------------------------------------------------------ */
/* Issue loop                                                          */
/* ------------------------------------------------------------------ */

export interface IssueLoopStep {
  id: string;
  title: string;
  detail: string;
  capabilityIds: CapabilityId[];
  skillIds: SuperpowersSkillId[];
}

export interface IssueLoop {
  issue: string;
  ironLaw: string;
  steps: IssueLoopStep[];
}
