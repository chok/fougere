import { Axes, Boundaries, CardForms, Generators, StringFormats } from '@fougere/schema';
import type { Registry } from '@fougere/registry';
import { BindingSources } from '../extension/BindingSources.js';
import { Markers } from '../extension/Markers.js';
import { Protocols } from '../extension/Protocol.js';
import { Sources } from '../extension/Source.js';
import { Transports } from '../extension/Transports.js';
import { Verbs } from '../wire/Verbs.js';
import { States } from './state/States.js';

/** Everything Fougere asks by name, which a package or a project adds to. */
export const registries: readonly Registry<any>[] = [
  Axes,
  BindingSources,
  Boundaries.aliases,
  Boundaries.decoders,
  Boundaries.encoders,
  CardForms,
  Generators,
  Markers,
  Protocols,
  Sources,
  States,
  StringFormats,
  Transports,
  Verbs,
];
