import { describe, expectTypeOf, it } from 'vitest';
import type { useCommand, useQuery } from '../dist/runtime/composables/useFougereData.js';

type Handler = { list(): Promise<{ id: string }[]> };
type Read = Awaited<ReturnType<typeof useQuery<Handler, 'post', 'list'>>>;

describe('the types a page gets from the published package', () => {
  it('keeps what an operation answers, which a build that loses `#imports` turns into any', () => {
    expectTypeOf<Read['data']>().not.toBeAny();
    expectTypeOf<Read['loading']>().not.toBeAny();
    expectTypeOf<
      ReturnType<typeof useCommand<Handler, 'post', 'list'>>['error']
    >().not.toBeAny();
  });
});
