import type SchemaBuilder from '@pothos/core';
import { BootError } from '@fougere/core';
import { upperFirst } from '@fougere/schema';

export type PothosBuilder = InstanceType<typeof SchemaBuilder>;
export type RootKind = 'query' | 'command';

/** An operation taking a root field: who answers it, as a refusal names it. */
export interface RootFieldOwner {
  /** Ex: `catalog/ChapterHandler.ofBook`. */
  origin: string;
  /** Ex: `chapter.ofBook`. */
  key: string;
}

/** A GraphQL schema being built: its Pothos builder, and the names and types it has so far. */
export class SchemaDraft {
  private static readonly byBuilder = new WeakMap<object, SchemaDraft>();

  private readonly typeOrigins = new Map<string, string>();
  private readonly rootFields = new Map<string, RootFieldOwner>();
  private readonly enums = new Map<string, { type: any; values: readonly string[] }>();
  private readonly sharedTypes = new Map<unknown, any>();
  private readonly kinds = new Set<RootKind>();

  private constructor(private readonly builder: any) {}

  static for(builder: PothosBuilder): SchemaDraft {
    const draft = SchemaDraft.byBuilder.get(builder) ?? new SchemaDraft(builder);
    SchemaDraft.byBuilder.set(builder, draft);

    return draft;
  }

  /**
   * An object type, refused when its name is another's.
   * Ex: the entity `OrderStatus` and the choices of `Order.status` are both `ShopOrderStatus`.
   */
  objectType(name: string, origin: string, fields: (t: any) => Record<string, any>): any {
    this.nameType(name, origin);

    return this.builder.objectRef(name).implement({ fields });
  }

  inputType(name: string, fields: (t: any) => Record<string, any>): any {
    return this.builder.inputType(name, { fields });
  }

  /** The type of the choices of a field; none when its name already holds other choices. */
  enumType(owner: string, fieldName: string, values: readonly string[]): any | undefined {
    const name = `${owner}${upperFirst(fieldName)}`;
    const known = this.enums.get(name);
    if (known) return known.values.join() === values.join() ? known.type : undefined;

    this.nameType(name, `the choices of ${owner}.${fieldName}`);
    const type = this.builder.enumType(name, { values });
    this.enums.set(name, { type, values });

    return type;
  }

  /** The type built for this key, built once; `reserve` hands it over before its fields are read, for one that holds itself. */
  shared(key: unknown, build: (reserve: (type: any) => void) => any): any {
    const known = this.sharedTypes.get(key);
    if (known) return known;

    const type = build((reserved) => this.sharedTypes.set(key, reserved));
    this.sharedTypes.set(key, type);

    return type;
  }

  /** An object type that may hold itself: its name is known before its fields are. */
  nestedType(name: string, fields: (t: any) => Record<string, any>): any {
    return this.shared(`output ${name}`, (reserve) => {
      const type = this.builder.objectRef(name);
      reserve(type);

      return type.implement({ fields });
    });
  }

  nameType(name: string, origin: string): void {
    const first = this.typeOrigins.get(name);
    if (first !== undefined && first !== origin) {
      throw new BootError({
        code: 'graphql-type-taken',
        subject: name,
        message: `Two GraphQL types would be named \`${name}\`: ${first} and ${origin}. Rename one of them.`,
      });
    }
    this.typeOrigins.set(name, origin);
  }

  /** Adds a root field, refused when another operation has its name. */
  addRootField(
    kind: RootKind,
    name: string,
    owner: RootFieldOwner,
    define: (t: any) => any,
  ): void {
    const first = this.rootFields.get(name);
    if (first !== undefined && first.origin !== owner.origin)
      this.refuseRootField(name, first, owner);

    this.rootFields.set(name, owner);
    this.kinds.add(kind);
    const fields = (t: any) => ({ [name]: define(t) });
    if (kind === 'query') this.builder.queryFields(fields);
    else this.builder.mutationFields(fields);
  }

  addFields(type: any, fields: Record<string, (t: any) => any>): void {
    if (Object.keys(fields).length === 0) return;

    this.builder.objectFields(type, (t: any) =>
      Object.fromEntries(
        Object.entries(fields).map(([name, define]) => [name, define(t)]),
      ),
    );
  }

  /** Whether an operation of this kind is served; GraphQL refuses a root type with no field. */
  serves(kind: RootKind): boolean {
    return this.kinds.has(kind);
  }

  private refuseRootField(
    name: string,
    first: RootFieldOwner,
    second: RootFieldOwner,
  ): never {
    throw new BootError({
      code: 'graphql-field-taken',
      subject: name,
      message:
        `Two operations have the same GraphQL field \`${name}\`:\n  ${first.origin}\n  ${second.origin}\n` +
        `Rename one of the methods, or name its field in the frond.config.ts of its frond:\n  operations: { '${second.key}': { graphql: '…' } }`,
    });
  }
}
