import { Key } from '../../wire/Key.js';
import { InputValidator, dotted, RowLifecycle, upperFirst } from '@fougere/schema';
import type { Container } from '@fougere/container';
import { BootError } from '../../BootError.js';
import type { Reason } from '../../Reason.js';
import type { FrondDescriptor } from '../../descriptor/FrondDescriptor.js';
import type { ValueSources } from '../../extension/ValueSources.js';
import type { Env } from './Env.js';

interface Valuing {
  name: 'values';
  up?(app: { fronds: readonly FrondDescriptor[]; container: Container }): Promise<void>;
}

/**
 * Reads, completes, judges and registers each value in its frond's scope.
 *
 * Documented: [values](https://fougere.dev/docs/data/values).
 */
export function valuing(values?: ValueSources): Valuing {
  if (!values) return { name: 'values' };

  return {
    name: 'values',
    up: async (app) => {
      const reasons: Reason[] = [];
      for (const frond of app.fronds) {
        const scopeKey = `frond:${frond.name}`;
        if (!app.container.has(scopeKey)) continue;
        const scope = app.container.resolve<Container>(scopeKey);

        for (const { name, entityClass } of frond.entities) {
          if (values.sourceOf(name) === undefined) continue;
          const fields = entityClass.getFields();
          const env = scope.has(Key.join('Env', entityClass.name)) ? scope.resolve<Env<unknown>>(Key.join('Env', entityClass.name)) : undefined;
          const read = env ? await env.read() as Record<string, unknown> | undefined : await values.read(name, entityClass);
          const verdict = new InputValidator(fields).validate(read ?? {});
          if (!verdict.success) {
            reasons.push(...verdict.errors.map((error) => ({
              code: 'value-invalid',
              subject: `${name}.${dotted(error.path)}`,
              frond: frond.name,
              message: error.message,
              filePath: values.where(name, entityClass, error.path[0] as string | undefined),
            })));
            continue;
          }
          scope.registerValue(upperFirst(name), new RowLifecycle(fields).create(verdict.data));
        }
      }
      if (reasons.length > 0) throw new BootError(reasons);
    },
  };
}
