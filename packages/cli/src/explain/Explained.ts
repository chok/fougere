import type {
  Binding,
  Cardinality,
  EffectiveOperation,
  OperationKind,
  Placement,
} from '@fougere/core';

export type ExplainedBinding = Binding['source'];

export interface ExplainedParameter {
  name: string;
  type: string | null;
  optional: boolean;
  nullable: boolean;
  undefinable: boolean;
  binding: ExplainedBinding | null;
}

export interface ExplainedCollector {
  typeName: string;
  class: string;
  file: string;
}

/** Stable, JSON-shaped projection of core's canonical EffectiveOperation. */
export interface ExplainResult {
  operation: string;
  handler: {
    class: string;
    address: string;
    method: string;
    file: string | null;
  };
  kind: OperationKind;
  description: string | null;
  input: string | null;
  output: { type: string; cardinality: Cardinality | null } | null;
  parameters: ExplainedParameter[];
  collectors: ExplainedCollector[];
  semantics: EffectiveOperation['semantics'];
  exposure: {
    surfaces: string[];
    adapters: string[];
  };
  frond: string;
  placement: Placement;
  remote: string | null;
  /** Where the work GOES, next to where it answers — and how much of it leaves the process. */
  reach: EffectiveOperation['reach'];
}

/** One operation as the listing shows it: what it is called, and where each protocol answers it. */
export interface ListedOperation {
  id: string;
  frond: string;
  address: string;
  kind: OperationKind;
  answers: Record<string, string>;
}

/** What this project serves, when no single operation was named. */
export interface ExplainListing {
  fronds: {
    name: string;
    placement: Placement;
    remote: string | null;
    operations: number;
  }[];
  protocols: string[];
  operations: ListedOperation[];
}
