import { Registry } from '@fougere/registry';
import type { CardForm } from './CardForm.js';
import { roleOnCard } from './RoleDescriptor.js';

/**
 * How a card writes an axis, when it is not as the field declares it.
 * Ex: `CardForms.register('tenancy', tenancyOnCard)`.
 */
export const CardForms = new Registry<CardForm>('card form', 'call CardForms.register(name, form)', [
  ['role', roleOnCard as CardForm],
]);
