import {
  lowerFirst,
  type Addresses,
  type AnyHandler,
  type FacadeName,
  type HandlerOf,
} from '@fougere/core/contract';
import type { EntityClass } from './EntityClass.js';

/** One facade from its address alone, for a project that generated none, or a test. */
export function facade<Address extends Addresses>(
  address: Address,
): FacadeName<HandlerOf<Address>, Address> {
  return { address };
}

/** The facade an entity class names, from which a form works out where it submits. */
export function facadeOf(entity: EntityClass): FacadeName<AnyHandler, string> {
  return { address: lowerFirst(entity.name) };
}
