import { Axes } from '../axis/Axes.js';
import { Shapes } from '../axis/shape/Shape.js';
import type { Field } from '../field/Field.js';
import { isObject } from '../lib/utils.js';
import { SchemaError } from '../SchemaError.js';
import type { ValidationError } from '../lib/ValidationError.js';
import { dotted, type ValidationResult } from '../lib/ValidationResult.js';
import { FieldValueValidator } from './FieldValueValidator.js';
import { JsonSchemaValidator } from './JsonSchemaValidator.js';

export class FieldDeclarationValidator {
  constructor(private readonly declaration: unknown) {}

  assert(key?: string): void {
    const { verdict } = this;
    if (verdict.success) return;
    const reasons = verdict.errors.map(({ path, message }) =>
      path.length > 0 ? `${dotted(path)}: ${message}` : message,
    );

    throw new SchemaError(`${key ? `Field '${key}': ` : ''}${reasons.join('; ')}`);
  }

  get verdict(): ValidationResult<Record<string, unknown>> {
    const declaration = this.declaration;

    if (!isObject(declaration)) {
      return {
        success: false,
        errors: [
          {
            path: [],
            message: `Expected an object — got ${SchemaError.inspect(declaration)}`,
          },
        ],
      };
    }

    const errors: ValidationError[] = [];

    if (declaration.shape === undefined) {
      errors.push({ path: ['shape'], message: 'Every field states a shape' });
    } else if (isObject(declaration.shape) && declaration.shape.type === undefined) {
      errors.push({ path: ['shape'], message: 'A field states the type of its shape' });
    }

    errors.push(...JsonSchemaValidator.for(Axes.fieldFormat).refusalsOf(declaration, []));

    for (const [name, axis] of Axes.entries) {
      errors.push(...(axis.refusals?.(declaration[name], declaration) ?? []));
    }

    if (errors.length === 0)
      errors.push(...this.valueRefusals(declaration as unknown as Field));

    return errors.length
      ? { success: false, errors }
      : { success: true, data: declaration };
  }

  private valueRefusals(field: Field): ValidationError[] {
    return [...this.boundRefusals(field), ...this.defaultRefusals(field)];
  }

  private boundRefusals({ shape }: Field): ValidationError[] {
    const message = Shapes.crossedBounds(shape);

    return message ? [{ path: ['shape'], message }] : [];
  }

  private defaultRefusals(field: Field): ValidationError[] {
    const create = field.lifecycle?.create;
    if (!isObject(create) || !('value' in create)) return [];
    const verdict = new FieldValueValidator(field).validate(create.value);

    return 'message' in verdict
      ? [
          {
            path: [],
            message: `the default ${JSON.stringify(create.value)} is not valid: ${verdict.message}.`,
          },
        ]
      : [];
  }
}
