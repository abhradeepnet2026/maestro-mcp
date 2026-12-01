/**
 * Maestro Engine — Shared context store.
 *
 * The memory that lets findings flow between tools and steps. The MCP server
 * keeps one per connection (stdio = one client per process); the dashboard
 * persists it in SQLite and rehydrates it.
 */
import { CAPABILITIES } from './capabilities';
import type {
  CapabilityId,
  ContextEntry,
  ContextEntryKind,
  EvidenceEntry,
  EvidenceStatus,
  Phase,
  SessionState,
  UsageEntry,
} from './types';

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export class SessionContext {
  task = '';
  intent?: SessionState['intent'];
  phase: Phase = 'research';
  craftPhase: SessionState['craftPhase'] = 'study';
  workflow: SessionState['workflow'] = [];
  entries: ContextEntry[] = [];
  evidence: EvidenceEntry[] = [];
  history: UsageEntry[] = [];

  constructor(init?: Partial<SessionState>) {
    if (init) {
      this.task = init.task ?? '';
      this.intent = init.intent;
      this.phase = init.phase ?? 'research';
      this.craftPhase = init.craftPhase ?? 'study';
      this.workflow = init.workflow ?? [];
      this.entries = init.entries ?? [];
      this.evidence = init.evidence ?? [];
      this.history = init.history ?? [];
    }
  }

  recordFinding(
    kind: ContextEntryKind,
    content: string,
    capability?: CapabilityId,
    phase?: Phase
  ): { entry: ContextEntry; influenced: CapabilityId[] } {
    const entry: ContextEntry = {
      id: uid(kind),
      kind,
      capability,
      content,
      phase: phase ?? this.phase,
      timestamp: Date.now(),
    };
    this.entries.push(entry);

    // Which capabilities' domains does this finding touch?
    const text = ` ${content.toLowerCase()} `;
    const influenced = CAPABILITIES.filter((cap) =>
      cap.signals.some((s) => text.includes(` ${s} `) || text.includes(` ${s}s `))
    ).map((cap) => cap.id);

    if (capability && !this.history.some((h) => h.capability === capability && h.phase === entry.phase)) {
      this.history.push({
        capability,
        phase: entry.phase,
        timestamp: Date.now(),
        resolved: kind === 'finding' || kind === 'decision',
      });
    }

    return { entry, influenced };
  }

  addEvidence(
    claim: string,
    status: EvidenceStatus,
    detail?: string,
    gateItemIds?: string[]
  ): EvidenceEntry {
    const entry: EvidenceEntry = {
      id: uid('ev'),
      claim,
      status,
      detail,
      gateItemIds,
      timestamp: Date.now(),
    };
    this.evidence.push(entry);
    return entry;
  }

  markUsed(capability: CapabilityId, phase?: Phase, resolved = true): void {
    this.history.push({
      capability,
      phase: phase ?? this.phase,
      timestamp: Date.now(),
      resolved,
    });
  }

  get openQuestions(): ContextEntry[] {
    return this.entries.filter((e) => e.kind === 'question');
  }

  get blockers(): ContextEntry[] {
    return this.entries.filter((e) => e.kind === 'blocker');
  }

  get decisions(): ContextEntry[] {
    return this.entries.filter((e) => e.kind === 'decision');
  }

  get unverified(): EvidenceEntry[] {
    return this.evidence.filter((e) => e.status === 'unverified');
  }

  digest(): string {
    const lines: string[] = [];
    lines.push(`# Maestro session context`);
    lines.push(`Task: ${this.task || '(none)'}`);
    lines.push(`Intent: ${this.intent ?? '(unset)'} · Phase: ${this.phase} · Craft loop: ${this.craftPhase}`);
    lines.push('');
    if (this.entries.length > 0) {
      lines.push(`## Entries (${this.entries.length})`);
      for (const e of this.entries.slice(-12)) {
        const cap = e.capability ? ` [${e.capability}]` : '';
        lines.push(`- (${e.kind}${cap}) ${e.content}`);
      }
      lines.push('');
    }
    if (this.evidence.length > 0) {
      lines.push(`## Evidence (${this.evidence.length})`);
      for (const ev of this.evidence.slice(-12)) {
        lines.push(`- [${ev.status}] ${ev.claim}${ev.detail ? ` — ${ev.detail}` : ''}`);
      }
      lines.push('');
    }
    if (this.history.length > 0) {
      const used = Array.from(new Set(this.history.map((h) => h.capability)));
      lines.push(`## Capability usage: ${used.join(', ')}`);
    }
    if (this.openQuestions.length > 0) {
      lines.push(``);
      lines.push(`## Open questions (${this.openQuestions.length})`);
      for (const q of this.openQuestions.slice(-6)) lines.push(`- ${q.content}`);
    }
    if (this.blockers.length > 0) {
      lines.push(``);
      lines.push(`## Blockers (${this.blockers.length})`);
      for (const b of this.blockers.slice(-6)) lines.push(`- ${b.content}`);
    }
    return lines.join('\n');
  }

  snapshot(): SessionState {
    return {
      task: this.task,
      intent: this.intent,
      phase: this.phase,
      craftPhase: this.craftPhase,
      workflow: this.workflow,
      entries: [...this.entries],
      evidence: [...this.evidence],
      history: [...this.history],
    };
  }

  static fromState(state: SessionState): SessionContext {
    return new SessionContext(state);
  }
}
