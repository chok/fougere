import type { FougereFieldAxes } from '../../FougereFieldAxes.js';
import type { FieldDescriptor } from './FieldDescriptor.js';
import type { FieldExtension } from './FieldExtension.js';
import type { TypeSet } from './TypeSet.js';

/** One difference between two versions of an entity. */
export type Change =
  | { kind: 'added'; field: string; to: FieldDescriptor; required: boolean }
  | { kind: 'removed'; field: string; from: FieldDescriptor; required: boolean }
  | { kind: 'renamed'; from: string; to: string; field: FieldDescriptor }
  | { kind: 'retyped'; field: string; from: TypeSet; to: TypeSet }
  | { kind: 'reshaped'; field: string; from: FieldDescriptor; to: FieldDescriptor }
  | { kind: 'required'; field: string; from: boolean; to: boolean }
  | { [Axis in keyof FougereFieldAxes]-?: {
    kind: 'restated';
    field: string;
    axis: Axis;
    from?: FieldExtension[Axis];
    to?: FieldExtension[Axis];
  } }[keyof FougereFieldAxes];
