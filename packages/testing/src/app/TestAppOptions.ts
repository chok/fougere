import type { Port } from '../stub/Port.js';
import type { Answers } from './Neighbours.js';

export interface TestAppOptions {
  /** The project to scan. */
  root?: string;
  /** Boot only these fronds, by name. Deduced from the position when absent. */
  fronds?: string[];
  /** The running test file, for hosts other than vitest. */
  testPath?: string;
  /** Where the rows go. */
  db?: string;
  /** Boots as the app `processes:` describes, the fronds it places reached at their url; false by default. */
  topology?: boolean;
  /**
   * Ports answered by a double, and what an operation of a frond the test does not mount answers.
   * Ex: `stub: [Pricing, { 'price.total': 4242 }]`.
   */
  stub?: readonly (Port | Answers)[] | Answers;
}
