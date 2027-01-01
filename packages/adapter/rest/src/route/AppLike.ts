import type {
  FougereFrondProtocols,
  HandlerEntry as CoreHandlerEntry,
  ProtocolConfig,
} from '@fougere/core';
import type { OperationMeta } from './OperationMeta.js';

export type HandlerEntry = Pick<CoreHandlerEntry, 'address' | 'surface' | 'exposed'>;

export interface FrondLike {
  name: string;
  handlers: HandlerEntry[];
  presenters: { entityName: string; fields: string[] }[];
  surfaces?: Record<string, string[]>;
  protocols?: FougereFrondProtocols;
}

/** What REST reads of an app. */
export interface AppLike {
  fronds: FrondLike[];
  /** What `fougere.config.ts` says to each protocol — where REST is mounted, a third party's routes. */
  protocols?: ProtocolConfig;
  /** The façade an address serves to one audience — `undefined` when none. */
  facadeFor(address: string, surface?: string): Record<string, Function> | undefined;
  /** Canonical operation table produced by core. */
  operationsFor(
    address: string,
    surface?: string,
  ): Map<string, OperationMeta> | undefined;
}
