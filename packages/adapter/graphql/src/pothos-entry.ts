/** The Pothos primitives — for what `registerAll` cannot derive, never to replace it. */
import { SchemaDraft, type PothosBuilder } from './draft/SchemaDraft.js';
import { HandlerOperations } from './operation/HandlerOperations.js';
import type { OperationsConfig } from './operation/OperationsConfig.js';
import type { InputConfig } from './type/InputConfig.js';
import { InputType } from './type/InputType.js';
import { ObjectType } from './type/ObjectType.js';
import type { TypeConfig } from './type/TypeConfig.js';

/** The GraphQL type a schema is read as. */
export function registerType(builder: PothosBuilder, config: TypeConfig): any {
  return new ObjectType(SchemaDraft.for(builder), config).register();
}

/** The GraphQL input for exactly this view — or none, when the view asks for nothing. */
export function registerInput(builder: PothosBuilder, config: InputConfig): any {
  return new InputType(SchemaDraft.for(builder), config).register();
}

/** Register a handler's GraphQL operations from its signatures. */
export function registerOperations(
  builder: PothosBuilder,
  config: OperationsConfig,
): void {
  new HandlerOperations(SchemaDraft.for(builder), config).register();
}
