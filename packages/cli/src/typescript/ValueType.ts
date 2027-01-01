import { Shapes, type FieldDescriptor } from '@fougere/schema';
import { propertyKey } from './syntax.js';

/** The type of a value, as TypeScript writes it from its description. */
export class ValueType {
  constructor(private readonly field: FieldDescriptor) {}

  /** An object type, its properties optional unless required. */
  static object(
    properties: Record<string, FieldDescriptor>,
    required: readonly string[] = [],
  ): string {
    const members = Object.entries(properties).map(
      ([name, field]) =>
        `${propertyKey(name)}${required.includes(name) ? '' : '?'}: ${new ValueType(field).text()}`,
    );

    return `{ ${members.join('; ')} }`;
  }

  text(): string {
    return this.alternatives().join(' | ');
  }

  private alternatives(): string[] {
    const { enum: values } = this.field;
    const types = Shapes.typesOf(this.field);
    const alternatives = values?.length
      ? values.map((value) => (value === null ? 'null' : JSON.stringify(value)))
      : [this.base(types.find((type) => type !== 'null'))];

    return [...new Set([...alternatives, ...(types.includes('null') ? ['null'] : [])])];
  }

  private base(type: string | undefined): string {
    const { format, items, properties, required } = this.field;
    switch (type) {
      case 'string':
        return format === 'date-time' ? 'Date' : 'string';
      case 'number':
      case 'integer':
        return 'number';
      case 'boolean':
        return 'boolean';
      case 'array':
        return items ? new ValueType(items).list() : 'string[]';
      case 'object':
        return properties
          ? ValueType.object(properties, required)
          : 'Record<string, unknown>';
      default:
        return 'unknown';
    }
  }

  /** Ex: `("news" | "tech")[]`. */
  private list(): string {
    return this.alternatives().length > 1 ? `(${this.text()})[]` : `${this.text()}[]`;
  }
}
