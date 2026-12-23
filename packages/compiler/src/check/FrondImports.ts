import { dirname, join, resolve } from 'node:path';
import type { Conventions } from '@fougere/core';
import type { FrondDescriptor } from '@fougere/core/descriptor';
import { SourceTree } from './SourceTree.js';

export interface CrossFrondImport {
  /** Stable rule name — the same vocabulary `Splittability` uses. */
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

interface Root {
  name: string;
  path: string;
  package: string | undefined;
}

/** What reaches into a frond by the path of a file, where a name or a call would follow it when it moves. */
export class FrondImports {
  private readonly roots: readonly Root[];

  constructor(fronds: readonly Pick<FrondDescriptor, 'name' | 'source'>[]) {
    this.roots = fronds.map(({ name, source }) => ({ name, path: resolve(source.path), package: source.package }));
  }

  /** Every relative import that resolves outside its own frond. */
  async crossing(): Promise<CrossFrondImport[]> {
    const found: CrossFrondImport[] = [];
    for (const root of this.roots) {
      for (const { filePath, specifier } of await new SourceTree(root.path).imports()) {
        const landed = resolve(dirname(filePath), specifier);
        if (!specifier.startsWith('.') || SourceTree.isInside(root.path, landed)) continue;
        const target = this.holding(landed);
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

    return found;
  }

  /** Every import a test outside the fronds makes into a frond's code rather than its declarations. */
  async fromTests(project: string, { dirs, scope }: Conventions): Promise<TestReachingCode[]> {
    const declarations = [dirs.entities, dirs.vocabulary];
    const found: TestReachingCode[] = [];
    for (const { filePath, specifier } of (await Promise.all(OUTSIDE_TESTS.map((one) => new SourceTree(join(project, one)).imports()))).flat()) {
      const landed = this.landingOf(specifier, filePath, scope);
      const target = landed && this.holding(landed);
      if (!landed || !target || declarations.some((one) => SourceTree.isInside(join(target.path, one), landed))) continue;
      found.push({
        rule: 'test-reaches-frond-code',
        filePath,
        specifier,
        target: target.name,
        message: `'${specifier}' reaches into the code of the frond '${target.name}'. A test under `
          + `${OUTSIDE_TESTS.map((one) => `${one}/`).join(' or ')} sees the app from outside: call it with `
          + `\`app.call('address.op')\`, and import only its ${declarations.join(' or ')}.`,
      });
    }

    return found;
  }

  private holding(path: string): Root | undefined {
    return this.roots.find((root) => SourceTree.isInside(root.path, path));
  }

  /** The file an import names, by its path or by the name of a frond. */
  private landingOf(specifier: string, filePath: string, scope: string): string | undefined {
    if (specifier.startsWith('.')) return resolve(dirname(filePath), specifier);
    if (!specifier.startsWith(`${scope}/`)) return undefined;
    const [name, ...rest] = specifier.slice(scope.length + 1).split('/');
    const frond = this.roots.find((root) => root.name === name);

    return frond && join(frond.path, ...rest);
  }
}
