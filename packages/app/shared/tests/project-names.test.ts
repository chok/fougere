/** The names a build may not shorten, read off the files of a project. */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_CONVENTIONS } from '@fougere/core';
import { HostedProject } from '../src/project.js';

function projectWith(files: string[]): HostedProject {
  const root = mkdtempSync(join(tmpdir(), 'fougere-names-'));
  for (const file of files) {
    mkdirSync(join(root, file, '..'), { recursive: true });
    writeFileSync(join(root, file), '');
  }

  return new HostedProject(root);
}
const namesOf = (files: string[]) => projectWith(files).entityNames(DEFAULT_CONVENTIONS).sort();

describe('the entities of a project', () => {
  it('are named after their files, those of another project included', () => {
    expect(namesOf(['fronds/blog/entities/Post.ts', 'fronds/user/entities/User.tsx', 'remotes/mail/entities/Letter.ts'])).toEqual(['Letter', 'Post', 'User']);
  });

  it('are nothing else that sits there, and none where nothing does', () => {
    expect(namesOf(['fronds/blog/entities/Post.ts', 'fronds/blog/entities/notes.md', 'fronds/blog/entities/Post.js.map', 'fronds/README.md', 'fronds/mail/handlers/MailHandler.ts'])).toEqual(['Post']);
    expect(namesOf([])).toEqual([]);
  });
});
