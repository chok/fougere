import type { Port } from '../stub/Port.js';
import type { Answers } from './Neighbours.js';
import type { Fault } from '../fault/Fault.js';

export interface TestAppOptions {
  /** The project to scan. */
  root?: string;
  /** Boot only these fronds, by name. Deduced from the position when absent. */
  fronds?: string[];
  /** The running test file, for hosts other than vitest. */
  testPath?: string;
  /** Where the rows go. */
  db?: string;
  /**
   * What breaks on the way to another process, by operation.
   * Ex: `faults: { 'price.total': down() }`.
   */
  faults?: Readonly<Record<string, Fault>>;
  /** A card written before any code: each frond it describes answers from it, judged as any card is. */
  card?: unknown;
  /** Mount what `platform:` gives each side; by default what the Vitest config provides, which is off. */
  platform?: boolean;
  /** A process of `processes:` started apart and reached over HTTP; by default the one the Vitest project provides. */
  process?: string;
  /** Boots as the app `processes:` describes, the fronds it places reached at their url; false by default. */
  topology?: boolean;
  /**
   * Ports answered by a double, and what an operation of a frond the test does not mount answers.
   * Ex: `stub: [Pricing, { 'price.total': 4242 }]`.
   */
  stub?: readonly (Port | Answers)[] | Answers;
}
