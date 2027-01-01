/** A class exported under another name is imported by the name it is exported under. */
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { emitAppOptions, scanProject } from '../src/index.js';

const root = realpathSync(mkdtempSync(join(import.meta.dirname, '.project-')));
const write = (file: string, text: string) => {
  mkdirSync(join(root, file, '..'), { recursive: true });
  writeFileSync(join(root, file), text);
};
afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('a class of a package', () => {
  it('is written by the name one imports, not by the one its file gives it', async () => {
    write(
      'node_modules/people/package.json',
      '{ "name": "people", "type": "module", "exports": { "types": "./index.d.ts", "import": "./index.js" } }',
    );
    write(
      'node_modules/people/index.js',
      "import { entity, primary } from '@fougere/schema';\nclass User extends entity({ id: primary() }) {}\nexport { User as Person };\n",
    );
    write(
      'node_modules/people/index.d.ts',
      'declare class User { id: string }\nexport { User as Person };\n',
    );
    write(
      'fronds/blog/services/PersonCollector.ts',
      "import { Collect } from '@fougere/core';\nimport { Person } from 'people';\nexport default class PersonCollector extends Collect<Person> { async resolve(): Promise<Person | undefined> { return undefined; } }\n",
    );
    const statement = emitAppOptions(await scanProject(root));

    expect(statement).toMatch(/import \{ Person as \w+ \} from 'people';/);
  }, 30_000);
});
