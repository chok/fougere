import type { TypeNode } from '@fougere/schema';
import type { Live } from './Live.js';

/** What the statement writer needs of an emitter's imports. */
export interface Aliases {
  aliasOf(value: Live): string | undefined;
  named(value: Live, filePath: string, name: string): string;
  /** A type written as a value, its function imported from the package that declares it: `Create(_0)`. */
  typeWriter(type: TypeNode, args: string): string;
  /** The entity class this name belongs to — what a `Partial<X>` names as its source. */
  classNamed(name: string): Live | undefined;
  /** A name the generated file imports from a package, written as it is. */
  imported(name: string, from: string): string;
}
