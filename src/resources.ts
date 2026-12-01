/**
 * Maestro MCP — resources.
 *
 * Static, addressable knowledge from the engine registry. MCP clients can
 * read these to ground their reasoning in the same data the tools use.
 */
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  CAPABILITIES,
  CRAFT_PHASES,
  DECISION_PRIORITIES,
  COMPLEMENTARITY,
  FINAL_QUESTIONS,
  MASTER_OPERATING_PRINCIPLE,
  PHASES,
  QUALITY_GATE,
  REUSABILITY_RULES,
  SUPERPOWERS_SKILLS,
} from './engine/index';

function json(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

export function registerResources(server: McpServer): void {
  server.registerResource(
    'capabilities',
    'maestro://capabilities',
    {
      title: 'Maestro Capability Registry',
      description: 'All 16 capabilities with signals, complements, affinities, usage and guard rails.',
      mimeType: 'application/json',
    },
    async (uri) => ({
      contents: [{ uri: uri.href, mimeType: 'application/json', text: json(CAPABILITIES) }],
    })
  );

  server.registerResource(
    'methodology',
    'maestro://methodology',
    {
      title: 'Maestro Methodology',
      description: 'The Master Operating Principle, decision priorities, complementarity matrix and final questions.',
      mimeType: 'text/markdown',
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'text/markdown',
          text: [
            '# Maestro Methodology',
            '',
            '## Master Operating Principle',
            '',
            MASTER_OPERATING_PRINCIPLE,
            '',
            '## Decision priorities (when capabilities overlap)',
            '',
            ...DECISION_PRIORITIES.map((p, i) => `${i + 1}. ${p}`),
            '',
            '## Tool complementarity (examples, not rigid assignments)',
            '',
            ...COMPLEMENTARITY.map((c) => `- **${c.area}**: ${c.capabilities.join(' + ')} — ${c.note}`),
            '',
            '## Reusability rules',
            '',
            ...REUSABILITY_RULES.map((r) => `- ${r}`),
            '',
            '## Final questions (for every important decision)',
            '',
            ...FINAL_QUESTIONS.map((q) => `- ${q}`),
          ].join('\n'),
        },
      ],
    })
  );

  server.registerResource(
    'superpowers',
    'maestro://superpowers',
    {
      title: 'Superpowers Skills Catalog',
      description: 'All 11 discipline skills: purpose, triggers, workflows, iron laws, chains and artifacts.',
      mimeType: 'application/json',
    },
    async (uri) => ({
      contents: [{ uri: uri.href, mimeType: 'application/json', text: json(SUPERPOWERS_SKILLS) }],
    })
  );

  server.registerResource(
    'phases',
    'maestro://phases',
    {
      title: 'Maestro Phase Model',
      description: 'The 11-phase network with goals, entry/exit signals, capability bundles and craft-loop mapping.',
      mimeType: 'application/json',
    },
    async (uri) => ({
      contents: [{ uri: uri.href, mimeType: 'application/json', text: json({ phases: PHASES, craftPhases: CRAFT_PHASES }) }],
    })
  );

  server.registerResource(
    'quality-gate',
    'maestro://quality-gate',
    {
      title: 'Master Quality Gate',
      description: 'The 9-category quality gate with per-item evidence requirements and closing actions.',
      mimeType: 'application/json',
    },
    async (uri) => ({
      contents: [{ uri: uri.href, mimeType: 'application/json', text: json(QUALITY_GATE) }],
    })
  );
}
