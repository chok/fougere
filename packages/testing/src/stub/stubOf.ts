import { Doubles, type Stub } from './Doubles.js';
import type { Port } from './Port.js';

/** A double for a port, each of its methods a spy, for the test of one class outside an app. */
export function stubOf<T>(port: Port): Stub<T> {
  return Doubles.double<T>(port);
}
