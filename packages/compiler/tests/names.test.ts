/**
 * The names as types — the fourth projection of one scan.
 *
 * A config designates classes, entities and fronds by string, and a string is the one thing here
 * that nothing reads back. What this pins is that the scan can hand TypeScript the list it
 * already holds, and that a port is written as a relation rather than one more flat union.
 */
import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { scanProject } from '../src/index.js';
import { NamesModule } from '@fougere/core/node';

const at = (fixture: string) => join(import.meta.dirname, fixture);

describe('the names file', () => {
  it('writes every kind the config can name', async () => {
    const written = new NamesModule(await scanProject(at('fixtures-refusals'))).text;

    for (const kind of ['frond', 'entity', 'handler', 'provider']) {
      expect(written).toMatch(new RegExp(`^\\s+${kind}: `, 'm'));
    }
  });

  /** A kind with nothing in it says `never`, so a config naming one is refused rather than free. */
  it('says never for a kind the project declares nothing of', async () => {
    const written = new NamesModule(await scanProject(at('fixtures-config-contract')))
      .text;

    expect(written).toMatch(/provider: never;/);
  });

  /**
   * A port maps to what extends it, not to every class in the project.
   *
   * `ports-swap` declares one port answered by three classes; a flat union would let a config
   * answer `Payment` with any of the others, which is what the boot refuses at its own level.
   */
  it('maps a port to the classes that extend it', async () => {
    const written = new NamesModule(await scanProject(at('../../../demos/ports-swap')))
      .text;

    expect(written).toMatch(
      /Payment: 'AuditingPayment' \| 'OgonePayment' \| 'StripePayment';/,
    );
    expect(written).not.toMatch(/Payment: .*'ProductHandler'/);
  });

  it('names a collector and the wrapper in front of it under Collect<Visitor>, which ports: may then choose', async () => {
    const written = new NamesModule(await scanProject(at('fixtures-collector-refuses')))
      .text;

    expect(written).toMatch(/'Collect<Visitor>': 'LockedVisitor' \| 'VisitorCollector';/);
  });

  /** `RepositoryBase` is returned by a call and declared in no file — the boot skips it too. */
  it('leaves out a base no file declares', async () => {
    const written = new NamesModule(await scanProject(at('../../../demos/ports-swap')))
      .text;

    expect(written).not.toMatch(/RepositoryBase/);
  });
});
