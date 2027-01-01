/**
 * Whether `pnpm contract:check` would notice: each form is misread once, and the project written with every form must
 * move. A break nobody notices is a hole in the check, and fails this command.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { breaks } from './contract/breaks.ts';

const EVERY_FORM = 'fixtures-every-form';
const breaking = pathToFileURL(
  path.join(import.meta.dirname, 'contract', 'breaking.ts'),
).href;

function checked(name?: string): { moved: boolean; output: string } {
  const run = spawnSync(
    process.execPath,
    [path.join(import.meta.dirname, 'contract-check.ts'), EVERY_FORM],
    {
      encoding: 'utf8',
      env: {
        ...process.env,
        ...(name
          ? { FOUGERE_CONTRACT_BREAK: name, NODE_OPTIONS: `--import ${breaking}` }
          : {}),
      },
    },
  );

  const output = run.stdout + run.stderr;

  return { moved: / (MOVED|FAIL)\b/.test(run.stdout), output };
}

const untouched = checked();
if (!/ same$/m.test(untouched.output)) {
  console.log(
    `The project of every form does not match its file before anything is broken:\n${untouched.output}`,
  );
  process.exit(1);
}

const stale = breaks.filter(
  ({ file, from }) =>
    !readFileSync(path.join(import.meta.dirname, '../packages', file), 'utf8').includes(
      from,
    ),
);
if (stale.length > 0) {
  console.log(
    `These breaks replace code that is gone, so they break nothing:\n${stale.map(({ name, file }) => `  ${name} — ${file}`).join('\n')}`,
  );
  process.exit(1);
}

const unnoticed = breaks.filter(({ name }) => {
  const { moved, output } = checked(name);
  console.log(
    `${name.padEnd(40)} ${moved ? 'noticed' : `UNNOTICED ${output.trim().split('\n').slice(-2).join(' ')}`}`,
  );

  return !moved;
});

console.log(`\n${breaks.length - unnoticed.length} of ${breaks.length} breaks noticed.`);
process.exit(unnoticed.length > 0 ? 1 : 0);
