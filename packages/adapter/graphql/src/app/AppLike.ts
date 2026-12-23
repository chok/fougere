import type { EntityEntry, HandlerEntry, ProviderEntry } from '@fougere/core';
import type { OperationMeta } from '../operation/OperationMeta.js';

export interface FrondHandler extends Pick<HandlerEntry, 'address' | 'surface' | 'exposed'> {
  operations: Map<string, OperationMeta>;
  ctor?: { name?: string };
}

interface PresenterFieldMeta {
  name: string;
  returnType?: string;
  /** The field emits a list per row, the page level of its return type removed. */
  list?: boolean;
  nullable?: boolean;
}

interface FrondPresenter {
  entityName: string;
  fields: string[];
  fieldMeta: PresenterFieldMeta[];
  /** The view each computed field emits, when the presenter declares one. */
  views?: Record<string, unknown>;
}

export interface FrondLike {
  name: string;
  entities: Pick<EntityEntry, 'name' | 'entityClass'>[];
  handlers: FrondHandler[];
  presenters: FrondPresenter[];
  /** What may stand in front of a presenter — `implements Partial<Present<Post>>` — and add its fields. */
  providers?: ProviderEntry[];
  surfaces?: Record<string, string[]>;
}

/** What GraphQL reads of an app. */
export interface AppLike {
  fronds: FrondLike[];
  /** Where each frond another process serves is — its own `/graphql` answers for it. */
  remotes?: Readonly<Record<string, string>>;
  /** The façade an address serves to one audience — `undefined` when none. */
  facadeFor(address: string, surface?: string): Record<string, Function> | undefined;
  /** Canonical operation table produced by core. */
  operationsFor(address: string, surface?: string): Map<string, OperationMeta> | undefined;
  /** The presenter of an entity — `undefined` when none. */
  presenterFor(entity: string): unknown | undefined;
}
