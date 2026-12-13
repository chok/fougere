import type { Shape } from '@fougere/schema';

/** Where each parameter of an operation gets its value, decided at boot and replayed per call. */

export type BindingSource =
  | { kind: 'collector'; typeName: string }
  /** `Fact<PostPublished>` — something that happened, not something a caller typed. */
  | { kind: 'fact'; factName: string }
  /** `Pipe<T>`: what this op answers is the fact every subscriber then receives. */
  | { kind: 'pipe'; factName: string }
  /** `shape` is what the value must be, a text when absent; `field` is where its rules are declared; `identifies` names the entity whose row it designates. */
  | { kind: 'param'; name: string; shape?: Shape; field?: { entity: string; name: string }; identifies?: string }
  | { kind: 'input' }
  /** Nothing fills it: the boot refuses the operation, quoting the type as it is written. */
  | { kind: 'unknown' }
  /** The whole query bag, for an op whose argument IS the options (list). */
  | { kind: 'query' }
  /** What the marker of this type gives, no request carrying it: `State`, `InvocationContext`. */
  | { kind: 'value'; type: string };

interface ParamBinding {
  name: string;
  source: BindingSource;
  optional: boolean;
}

export type BindingPlan = ParamBinding[];
