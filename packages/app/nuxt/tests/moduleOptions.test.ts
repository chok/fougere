import { describe, expect, it } from 'vitest';
import { ModuleOptions } from '../src/project/ModuleOptions.js';

describe('the module options of nuxt.config', () => {
  it('state the config, without the root they place the fronds by', () => {
    expect(
      new ModuleOptions({ root: '../..', state: { cart: { cookie: {} } } } as never)
        .config,
    ).toEqual({ state: { cart: { cookie: {} } } });
  });

  it('refuse one that holds code, which JSON would hand over emptied', () => {
    expect(
      () =>
        new ModuleOptions({ platform: [{ name: 'log', up: () => undefined }] } as never)
          .config,
    ).toThrow(/fougere\.platform .*fougere\.config\.ts/);
  });
});
