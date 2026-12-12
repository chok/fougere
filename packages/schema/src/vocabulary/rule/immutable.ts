import { vocabulary } from '../vocabulary.js';
import { Field } from '../../field/Field.js';

export const immutable: <T, Marks extends string>(field: Field<T, Marks>) => Field<T, Marks | 'immutable'> = vocabulary(
  'immutable',
  () => ({
    lifecycle: { update: 'forbidden' },
  }),
);
