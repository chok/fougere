import type { SchemaView } from '@fougere/schema';
import type { Ctor } from '../Ctor.js';
import type { CollectorEntry } from '../descriptor/CollectorEntry.js';
import type { ExtensionEntry } from '../descriptor/ExtensionEntry.js';
import type { FrondConfig } from '../descriptor/FrondConfig.js';
import type { FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import type { PresenterFieldMeta } from '../descriptor/PresenterFieldMeta.js';
import type { SeedEntry } from '../descriptor/SeedEntry.js';
import type { Declared } from './Declared.js';
import type { DeclaredHandler } from './DeclaredHandler.js';
import type { DeclaredSubject } from './DeclaredSubject.js';
import { WrittenFrond } from './WrittenFrond.js';

/** What a declaration states about one frond. Everything else is derived from the classes. */
export interface FrondDeclaration extends Pick<FrondConfig, 'pipes' | 'surfaces' | 'protocols' | 'ports'> {
  /** An entity, or one named otherwise than its class — a derivation's name is its file's. */
  entities?: (SchemaView | { entity: SchemaView; name: string })[];
  handlers?: (Ctor | DeclaredHandler)[];
  /** A computed field IS a method; what TypeScript erases of it — its type, its parameters — is `fieldMeta`. */
  presenters?: (Ctor | DeclaredSubject & { fieldMeta?: PresenterFieldMeta[] })[];
  collectors?: (Ctor | DeclaredSubject & Pick<CollectorEntry, 'errors'>)[];
  providers?: Declared[];
  seeds?: { entityName: string; data: SeedEntry['data'] }[];
  /** The import scope this frond answers under. Defaults to the conventional one. */
  scope?: string;
  /** What `frond.config.ts` states — the third producer of an operation contract. */
  operationsOverrides?: FrondDescriptor['operationsOverrides'];
  /** The file each value is declared in, which a refusal names. */
  files?: readonly (readonly [unknown, string])[];
  /** The frond's `frond.config.ts`, imported — read the way the scan reads the file. */
  config?: FrondConfig;
  /** What rises with the process serving this frond — the same thing its `extensions/` states. */
  extensions?: (ExtensionEntry['extension'] & { name: string })[];
}

/** State a frond without reading a disk. */
export function frond(name: string, declared: FrondDeclaration = {}): FrondDescriptor {
  return new WrittenFrond(name, declared).descriptor();
}
