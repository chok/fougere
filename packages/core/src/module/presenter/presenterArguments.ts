import type { BindingPlan } from '../../wire/binding.js';
import { bindingOf, type Collected } from '../../frond/DeclaredOperation.js';
import type { InvocationContext } from '../../wire/InvocationContext.js';
import type { PresenterEntry } from '../../descriptor/PresenterEntry.js';
import type { ArgumentResolver } from '../../dispatch/ArgumentResolver.js';
import type { PresenterArgs } from './PresenterArgs.js';

/** Where each computed field's extra arguments come from. */
export function presenterPlans(
  meta: PresenterEntry,
  collected: Collected,
): Map<string, BindingPlan> {
  const plans = new Map<string, BindingPlan>();
  for (const field of meta.fieldMeta) {
    if (field.params && Object.keys(field.params).length > 0) plans.set(field.name, bindingOf(field.params, collected));
  }

  return plans;
}

/** The invocation-dependent arguments of every computed presenter field. */
export async function presenterArguments(
  plans: Map<string, BindingPlan>,
  invocation: InvocationContext,
  resolver: ArgumentResolver,
): Promise<PresenterArgs> {
  const argumentsByField: PresenterArgs = {};

  for (const [field, plan] of plans) {
    argumentsByField[field] = await resolver.resolve(plan, invocation);
  }

  return argumentsByField;
}
