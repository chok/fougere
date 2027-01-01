import { ANONYMOUS_SCHEMA_NAME, Card, type SchemaView } from '@fougere/schema';
import type { JsonObject } from './OpenApiDocument.js';

interface LifecycleRules {
  create?: unknown;
  update?: unknown;
}

/** The schemas a document names once and refers to. */
export class NamedSchemas {
  private static readonly REFUSAL: JsonObject = {
    type: 'object',
    properties: {
      code: { type: 'string' },
      message: { type: 'string' },
      details: { type: 'object' },
      trackingId: { type: 'string', description: 'What the logs name it by.' },
    },
    required: ['code', 'message'],
  };

  readonly all: Record<string, JsonObject> = { Refusal: NamedSchemas.REFUSAL };

  private readonly nameOf = new Map<SchemaView, string>();

  /** A reference to the schema, a view cut from an entity being named by its use. Ex: `PostUpdateInput`. */
  refOf(view: SchemaView, usedAs: string): JsonObject {
    const name = this.nameOf.get(view) ?? this.add(view, usedAs);
    this.nameOf.set(view, name);

    return { $ref: `#/components/schemas/${name}` };
  }

  private add(view: SchemaView, usedAs: string): string {
    const { 'x-fougere-derived': derived, ...card } = Card.fromSchema(view).descriptor;
    const isPatch = view.getOpts().patch === true;
    const descriptor = { ...card, properties: NamedSchemas.propertiesOf(card.properties as Record<string, JsonObject>, isPatch) };
    const text = JSON.stringify(descriptor);
    const same = Object.keys(this.all).find((name) => JSON.stringify(this.all[name]) === text);
    if (same) return same;

    const title = card.title === ANONYMOUS_SCHEMA_NAME ? '' : card.title ?? 'Row';
    const name = this.freeName(derived || !title ? title + usedAs : title);
    this.all[name] = { ...descriptor, title: name };

    return name;
  }

  private freeName(name: string): string {
    let free = name;
    for (let count = 2; this.all[free]; count++) free = `${name}${count}`;

    return free;
  }

  /** What the server fills is read only, and what never changes is left out of a change. */
  private static propertiesOf(properties: Record<string, JsonObject>, isPatch: boolean): Record<string, JsonObject> {
    return Object.fromEntries(Object.entries(properties)
      .map(([name, property]) => [name, property, (property['x-fougere'] as { lifecycle?: LifecycleRules } | undefined)?.lifecycle ?? {}] as const)
      .filter(([, , lifecycle]) => !(isPatch && lifecycle.update === 'forbidden'))
      .map(([name, property, lifecycle]) => [name, NamedSchemas.isFilledByServer(lifecycle) ? { ...property, readOnly: true } : property]));
  }

  private static isFilledByServer({ create }: LifecycleRules): boolean {
    return create === 'now' || (typeof create === 'object' && create !== null && 'generate' in create);
  }
}
