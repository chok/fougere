/** A frond reaching into another one by FILE PATH. */
import { type FrondDescriptor } from '@fougere/core/descriptor';
import type { Conventions } from '@fougere/core';
import { loadTS } from './scan/TypeProgram.js';
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve, dirname, relative, isAbsolute } from 'node:path';

export interface CrossFrondImport {
  /** Stable rule name — the same vocabulary `verify()` uses. */
  rule: 'cross-frond-import';
  /** The frond doing the reaching. */
  frond: string;
  filePath: string;
  /** The specifier as written. */
  specifier: string;
  /** The frond the path lands in — absent when it lands outside every frond. */
  target?: string;
  message: string;
}

function inside(parent: string, child: string): boolean {
  const rel = relative(parent, child);

  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel);
}

async function sourcesUnder(dir: string): Promise<string[]> {
  const out: string[] = [];
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await sourcesUnder(full));
    else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) out.push(full);
  }

  return out;
}

/** Every relative import that resolves outside its own frond. */
export async function crossFrondImports(
  fronds: readonly Pick<FrondDescriptor, 'name' | 'source'>[],
): Promise<CrossFrondImport[]> {
  const typescript = await loadTS();
  const roots = fronds.map((frond) => ({
    name: frond.name, path: resolve(frond.source.path), package: frond.source.package,
  }));
  const found: CrossFrondImport[] = [];

  for (const root of roots) {
    for (const filePath of await sourcesUnder(root.path)) {
      const text = await readFile(filePath, 'utf8').catch(() => undefined);
      if (text === undefined) continue;

      for (const { fileName: specifier } of typescript.preProcessFile(text, true, true).importedFiles) {
        if (!specifier.startsWith('.')) continue;
        const landed = resolve(dirname(filePath), specifier);
        if (inside(root.path, landed)) continue;

        const target = roots.find((other) => other.name !== root.name && inside(other.path, landed));
        found.push({
          rule: 'cross-frond-import',
          frond: root.name,
          filePath,
          specifier,
          ...(target ? { target: target.name } : {}),
          message: target
            ? `'${specifier}' reaches into the frond '${target.name}' by a relative path, which breaks the day `
              + `'${target.name}' moves. Import it as '${target.package}/…' instead.`
            : `'${specifier}' reaches outside the frond '${root.name}', into no frond. `
              + `It will be missing when '${root.name}' is deployed on its own.`,
        });
      }
    }
  }

  return found;
}

export interface TestReachingCode {
  rule: 'test-reaches-frond-code';
  filePath: string;
  specifier: string;
  /** The frond whose code the test reaches. */
  target: string;
  message: string;
}

/** Where the tests that see an app from outside sit, below the project root. */
export const OUTSIDE_TESTS = ['tests', 'e2e'] as const;

/** Every import a test outside the fronds makes into a frond's code rather than its declarations. */
export async function testsReachingCode(
  root: string,
  fronds: readonly Pick<FrondDescriptor, 'name' | 'source'>[],
  conventions: Conventions,
): Promise<TestReachingCode[]> {
  const typescript = await loadTS();
  const roots = fronds.map((frond) => ({ name: frond.name, path: resolve(frond.source.path) }));
  const declarations = [conventions.dirs.entities, conventions.dirs.vocabulary];
  const found: TestReachingCode[] = [];

  for (const directory of OUTSIDE_TESTS) {
    for (const filePath of await sourcesUnder(join(root, directory))) {
      const text = await readFile(filePath, 'utf8').catch(() => undefined);
      if (text === undefined) continue;

      for (const { fileName: specifier } of typescript.preProcessFile(text, true, true).importedFiles) {
        const landed = landingOf(specifier, filePath, roots, conventions.scope);
        if (!landed) continue;
        const target = roots.find((frond) => inside(frond.path, landed));
        if (!target) continue;
        if (declarations.some((declared) => inside(join(target.path, declared), landed))) continue;

        found.push({
          rule: 'test-reaches-frond-code',
          filePath,
          specifier,
          target: target.name,
          message: `'${specifier}' reaches into the code of the frond '${target.name}'. A test under `
            + `${OUTSIDE_TESTS.map((one) => `${one}/`).join(' or ')} sees the app from outside: call it through `
            + `'${conventions.scope}/facade', and import only its ${declarations.join(' or ')}.`,
        });
      }
    }
  }

  return found;
}

function landingOf(
  specifier: string,
  filePath: string,
  roots: readonly { name: string; path: string }[],
  scope: string,
): string | undefined {
  if (specifier.startsWith('.')) return resolve(dirname(filePath), specifier);
  if (!specifier.startsWith(`${scope}/`)) return undefined;
  const [name, ...rest] = specifier.slice(scope.length + 1).split('/');
  const frond = roots.find((one) => one.name === name);

  return frond ? join(frond.path, ...rest) : undefined;
}
