import type { FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import type { FrondDeclaration } from './FrondDeclaration.js';
import { WrittenFrond } from './WrittenFrond.js';

/** State a frond without reading a disk. */
export function frond(name: string, declared: FrondDeclaration = {}): FrondDescriptor {
  return new WrittenFrond(name, declared).descriptor();
}
