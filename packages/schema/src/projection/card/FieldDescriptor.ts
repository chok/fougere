import type { Shape } from '../../axis/shape/Shape.js';
import type { JSONSchema7TypeName } from 'json-schema';
import type { FieldExtension } from './FieldExtension.js';

export type FieldDescriptor = Partial<Omit<Shape, 'type' | 'items' | 'properties'>> & {
  type?: JSONSchema7TypeName | JSONSchema7TypeName[];
  items?: FieldDescriptor;
  properties?: Record<string, FieldDescriptor>;
  'x-fougere'?: FieldExtension;
};
