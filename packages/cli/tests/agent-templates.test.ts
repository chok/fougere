import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const templatesRoot = join(import.meta.dirname, '..', 'templates');
const agentTemplates = readdirSync(templatesRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .flatMap((entry) =>
    ['CLAUDE.md', 'AGENTS.md'].map((file) => join(templatesRoot, entry.name, file)),
  )
  .filter(existsSync);
const claudeTemplates = agentTemplates.filter((file) => file.endsWith('/CLAUDE.md'));
const agentsTemplates = agentTemplates.filter((file) => file.endsWith('/AGENTS.md'));

describe('agent templates describe the storage boundary', () => {
  it('covers every shipped CLAUDE/AGENTS template', () => {
    expect(
      agentTemplates.map((file) => file.slice(templatesRoot.length + 1)).sort(),
    ).toEqual(['workspace/AGENTS.md', 'workspace/CLAUDE.md']);
  });

  for (const file of claudeTemplates) {
    it(`${file.slice(templatesRoot.length + 1)} imports AGENTS.md and points agents at Repository`, () => {
      const contents = readFileSync(file, 'utf8');

      expect(contents).toContain('@AGENTS.md');
      expect(contents).not.toContain(
        '`Storage`, injected by type, is the only data access',
      );
      expect(contents).toContain('Never inject `Storage` directly');
      expect(contents).toContain('Repository<Product>');
      expect(contents).toContain('extends Repository<Product>');
    });
  }

  for (const file of agentsTemplates) {
    it(`${file.slice(templatesRoot.length + 1)} says how to write, test and check, and leaves the model to CLAUDE.md`, () => {
      const contents = readFileSync(file, 'utf8');

      expect(contents).not.toContain(
        '`Storage`, injected by type, is the only data access',
      );
      expect(contents).toContain('`CLAUDE.md` holds the model');
      expect(contents).toContain('testApp({ split: true })');
      expect(contents).toContain('__run__ test:all');
    });
  }
});
