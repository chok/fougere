import { upperFirst, type SchemaDescriptor } from '@fougere/schema';
import { docCommentOf, isIdentifier, propertyKey } from './syntax.js';
import { ValueType } from './ValueType.js';

export interface EntityTypesOptions {
  name?: string;
  exported?: boolean;
}

/** An entity as the class a project writes for it, from its card. */
export class EntityTypes {
  private constructor(private readonly descriptor: SchemaDescriptor) {}

  static of(descriptor: SchemaDescriptor): EntityTypes {
    return new EntityTypes(descriptor);
  }

  render({ name = upperFirst(this.descriptor.title ?? 'Schema'), exported = true }: EntityTypesOptions = {}): string {
    if (!isIdentifier(name)) throw new Error(`'${name}' is not a TypeScript identifier — it cannot name a generated declaration`);

    const card = JSON.stringify(this.descriptor, null, 2).replaceAll('\n', '\n  ');

    return `${exported ? 'export ' : ''}class ${name} extends Card.fromDescriptor<${this.row()}>(${card}).toSchema() {}`;
  }

  /** The type of a row, a line per field under its sentence. */
  private row(): string {
    const fields = Object.entries(this.descriptor.properties ?? {});
    if (fields.length === 0) return '{}';

    const lines = fields.map(([name, field]) => `${docCommentOf(field.description, '  ')}  ${propertyKey(name)}: ${new ValueType(field).text()};`);

    return `{\n${lines.join('\n')}\n}`;
  }
}
