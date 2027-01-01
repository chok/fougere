import { describe, expect, it } from 'vitest';
import { Invocation } from '../src/wire/Invocation.js';
import { ArgumentResolver } from '../src/dispatch/ArgumentResolver.js';
import { FieldArguments } from '../src/module/presenter/FieldArguments.js';
import type { PresenterFieldMeta } from '../src/descriptor/PresenterFieldMeta.js';

const fields: PresenterFieldMeta[] = [
  { name: 'label', params: {} },
  { name: 'viewerLabel', params: { prefix: 'string' } },
];

describe('a presenter reads its plan once and its values per call', () => {
  it('plans only the fields that declare invocation-dependent parameters', () => {
    const { plans } = FieldArguments.forFields(fields, new Set());

    expect([...plans.keys()]).toEqual(['viewerLabel']);
    expect(plans.get('viewerLabel')).toEqual([
      {
        name: 'prefix',
        source: { kind: 'param', name: 'prefix', shape: { type: 'string' } },
        optional: false,
      },
    ]);
  });

  it('resolves those plans against the invocation it is handed', async () => {
    await expect(
      FieldArguments.forFields(fields, new Set()).resolve(
        Invocation.from({ query: { prefix: '#' } }),
        new ArgumentResolver(),
      ),
    ).resolves.toEqual({ viewerLabel: ['#'] });
  });

  it('answers two invocations from one plan without carrying the first over', async () => {
    const args = FieldArguments.forFields(fields, new Set());
    const resolver = new ArgumentResolver();

    const first = await args.resolve(
      Invocation.from({ query: { prefix: '#' } }),
      resolver,
    );
    const second = await args.resolve(
      Invocation.from({ query: { prefix: '@' } }),
      resolver,
    );

    expect(first).toEqual({ viewerLabel: ['#'] });
    expect(second).toEqual({ viewerLabel: ['@'] });
  });
});
