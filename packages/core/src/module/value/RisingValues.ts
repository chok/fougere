import type { Container } from '@fougere/container';
import { dotted, InputValidator, RowLifecycle, upperFirst } from '@fougere/schema';
import type { App } from '../../boot/App.js';
import type { Extension } from '../../boot/Extension.js';
import { BootError } from '../../BootError.js';
import type { EntityEntry } from '../../descriptor/EntityEntry.js';
import type { Frond } from '../../descriptor/Frond.js';
import type { ValueSources } from '../../extension/ValueSources.js';
import type { Reason } from '../../Reason.js';
import { Key } from '../../wire/Key.js';
import type { Env } from './Env.js';

/**
 * Each entity held as one value, read, judged and handed to its frond as the app rises.
 *
 * Documented: [values](https://fougere.dev/docs/data/values).
 */
export class RisingValues implements Extension {
  readonly name = 'values';

  constructor(private readonly values: ValueSources | undefined) {}

  /** Refuses with every value that does not hold, not the first. */
  async up({ fronds, container }: Pick<App, 'fronds' | 'container'>): Promise<void> {
    const reasons: Reason[] = [];
    for (const frond of fronds) {
      const key = `frond:${frond.name}`;
      if (!container.has(key)) continue;
      const scope = container.resolve<Container>(key);
      const entities = frond.entities.filter(
        ({ name }) => this.values?.sourceOf(name) !== undefined,
      );
      for (const entity of entities)
        reasons.push(...(await this.register(entity, frond, scope)));
    }
    if (reasons.length > 0) throw new BootError(reasons);
  }

  private async register(
    entity: EntityEntry,
    frond: Frond,
    scope: Container,
  ): Promise<Reason[]> {
    const { name, entityClass } = entity;
    const fields = entityClass.getFields();
    const verdict = new InputValidator(fields).validate(
      (await this.read(entity, scope)) ?? {},
    );
    if (verdict.success) {
      scope.registerValue(
        upperFirst(name),
        new RowLifecycle(fields).create(verdict.data),
      );

      return [];
    }

    return verdict.errors.map(({ path, message }) => ({
      code: 'value-invalid',
      subject: `${name}.${dotted(path)}`,
      frond: frond.name,
      message,
      filePath: this.values!.where(name, entityClass, path[0]),
    }));
  }

  /** What its source holds, through the wrappers the frond puts in front of `Env`. */
  private read(
    { name, entityClass }: EntityEntry,
    scope: Container,
  ): Promise<Record<string, unknown> | undefined> {
    const key = Key.join('Env', entityClass.name);

    return scope.has(key)
      ? scope.resolve<Env<Record<string, unknown>>>(key).read()
      : this.values!.read(name, entityClass);
  }
}
