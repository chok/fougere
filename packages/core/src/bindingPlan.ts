import type { BindingPlan, BindingSource } from './wire/binding.js';
import type { Param } from './wire/Param.js';
import { lowerFirst } from '@fougere/schema';
import { BindingSources } from './extension/BindingSources.js';
import { Markers } from './extension/Markers.js';

const PRIMITIVES = new Set(['string', 'number', 'boolean']);

function coercionFor(typeName: string): 'number' | 'boolean' | undefined {
  if (typeName === 'number') return 'number';
  if (typeName === 'boolean') return 'boolean';

  return undefined;
}

/** Build a BindingPlan from parsed method params. */
export function computeBindingPlan(
  params: Param[],
  collectorTypeNames: ReadonlySet<string>,
): BindingPlan {
  return params.map((param) => ({
    name: param.name,
    source: sourceOf(param, collectorTypeNames),
    optional: param.optional ?? false,
  }));
}

function markedSource({ type }: Param): BindingSource | undefined {
  const marker = Markers.find(type.name);
  const [argument] = type.generics ?? [];
  if (marker?.listens) return argument && { kind: marker.answer ? 'pipe' : 'fact', factName: lowerFirst(argument.name) };
  if (marker?.value) return { kind: 'value', type: type.name };

  return marker?.request && !argument && 'listOptions' in marker.request() ? { kind: 'query' } : undefined;
}

function sourceOf(param: Param, collectorTypeNames: ReadonlySet<string>): BindingSource {
  const marked = markedSource(param);
  if (marked) return marked;
  for (const source of BindingSources.all) {
    const bound = source.bind(param, collectorTypeNames);
    if (bound) return bound;
  }

  const typeName = param.type.name;
  if (PRIMITIVES.has(typeName)) {
    const { field, identifies } = param.type;

    return { kind: 'param', name: param.name, coerce: coercionFor(typeName), ...(field && { field }), ...(identifies && { identifies }) };
  }

  return { kind: 'input' };
}
