import type { FougereFieldAxes } from '../../FougereFieldAxes.js';
import type { RoleDescriptor } from './RoleDescriptor.js';

export type FieldExtension = {
  [Axis in keyof FougereFieldAxes]?: Axis extends 'role'
    ? RoleDescriptor
    : FougereFieldAxes[Axis];
} & { [axis: string]: unknown };
