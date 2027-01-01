import { describe, it, expect } from 'vitest';
import type { App } from '@fougere/core';
import { checkContract } from './checkContract.js';
import { checkDoors } from './checkDoors.js';
import type { CheckAllOptions } from './CheckOptions.js';
import { checkOutput } from './checkOutput.js';

/** The whole suite, for every entity the app serves, from a file that names none of them. */
export function checkAll(
  app: App,
  { except = [], facades = true, ...options }: CheckAllOptions = {},
): void {
  const served = app.fronds.flatMap((frond) => {
    const addresses = new Set(
      frond.handlers
        .filter((handler) => !handler.surface)
        .map((handler) => handler.address),
    );

    return frond.entities.filter(
      ({ name }) => addresses.has(name) && !except.includes(name),
    );
  });

  describe('what this app serves', () => {
    it('is not empty — an empty suite proves nothing and still passes', () => {
      expect(served.length).toBeGreaterThan(0);
    });
  });

  for (const { entityClass } of served) {
    checkContract(app, entityClass, options);
    checkOutput(app, entityClass, options);
    if (facades) checkDoors(app, entityClass, options);
  }
}
