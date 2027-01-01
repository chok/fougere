import {
  Lifecycle,
  Role,
  Visibility,
  type Field,
  type Fields,
  type SchemaView,
} from '@fougere/schema';
import { generateSync, type JsonSchema } from 'json-schema-faker';
import type { SampleOptions } from './SampleOptions.js';

/** Values an entity admits, drawn from its shapes: the same ones for the same seed. */
export class Sample {
  private readonly seed: number;

  constructor(
    private readonly entity: SchemaView,
    { seed }: SampleOptions = {},
  ) {
    this.seed = seed ?? Sample.seedOf(entity.name ?? 'anonymous');
  }

  /** What a client may send, `given` kept as it is. */
  input(given: Record<string, unknown> = {}): Record<string, unknown> {
    const fields = new Visibility(this.entity.getFields()).input;
    this.refuseReferences(fields, given);

    return Object.fromEntries(
      Object.entries(fields).map(([name, field], position) => [
        name,
        name in given ? given[name] : this.draw(field, position),
      ]),
    );
  }

  /** What a server may answer. */
  output(): Record<string, unknown> {
    return Object.fromEntries(
      Object.entries(new Visibility(this.entity.getFields()).output).map(
        ([name, field], position) => [name, this.draw(field, position)],
      ),
    );
  }

  /** The fields of an input an update may change. */
  static changeable(
    entity: SchemaView,
    input: Record<string, unknown>,
  ): Record<string, unknown> {
    return Object.fromEntries(
      Object.entries(input).filter(
        ([name]) => new Lifecycle(entity.getFields()[name]!).update !== 'forbidden',
      ),
    );
  }

  private draw(field: Field, position: number): unknown {
    return generateSync(field.shape as JsonSchema, { seed: this.seed + position });
  }

  private refuseReferences(fields: Fields, given: Record<string, unknown>): void {
    const missing = Object.entries(fields)
      .filter(
        ([name, field]) => new Role(field).relation?.kind === 'one' && !(name in given),
      )
      .map(([name]) => name);
    if (missing.length === 0) return;

    throw new Error(
      `[sampleInput] ${missing.join(', ')} ${missing.length > 1 ? 'point' : 'points'} to other rows, which a generated id cannot do. ` +
        `Pass the ids: sampleInput(Entity, { ${missing.map((name) => `${name}: '…'`).join(', ')} }).`,
    );
  }

  static seedOf(name: string): number {
    return (
      Math.abs(
        [...name].reduce(
          (hash, character) => (hash * 31 + character.charCodeAt(0)) | 0,
          0,
        ),
      ) || 1
    );
  }
}
