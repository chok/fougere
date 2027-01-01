import { describe, expect, it } from 'vitest';
import { Format } from '@fougere/schema';
import { BootError, Sources } from '../src/index.js';

Sources.register('unreachable', {
  format: Format.object('source/unreachable')
    .key('type', Format.tokens(['unreachable']))
    .closed(),
  open: () => {
    throw new Error('the directory does not exist');
  },
});

describe('a source that does not open', () => {
  it('refuses the boot naming its entry, with what the engine said', () => {
    const opening = () => Sources.open({ type: 'unreachable' }, 'sources.main');

    expect(opening).toThrow(BootError);
    expect(opening).toThrow(
      /\[source-unopened\] sources\.main\s+It could not be opened: the directory does not exist/,
    );
  });
});
