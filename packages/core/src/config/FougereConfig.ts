import type { LogLevel } from '../builtin/LogLevel.js';
import type { ConventionsInput } from './ConventionsInput.js';
import type { SourceConfig } from '../extension/SourceConfig.js';
import type { PortChoice } from '../extension/PortChoice.js';
import type { ProtocolConfig } from '../extension/Protocol.js';
import type { FrondEntries } from './FrondEntries.js';
import type { NameOf } from '../NameOf.js';
import type { StateEntry } from '../extension/FougereStates.js';
import type { ServerConfig } from './ServerConfig.js';
import type { AppEntry, ProcessEntry } from './Topology.js';
import type { Extension } from '../boot/Extension.js';

export interface FougereConfig {
  /** Where entities live: a name, a type and its options, then `rows:` and `values:`. */
  sources?: Record<string, SourceConfig>;
  /** The names the scan reads: the import scope, the fronds directory, every convention directory. */
  conventions?: ConventionsInput;
  /** How much every logger says. */
  logLevel?: LogLevel;
  /** How many bytes a caller may send in one call — 2 MiB when unsaid. Consulted at every door. */
  maxBodyBytes?: number;
  /** What this app is made of, keyed by frond name or module specifier. */
  fronds?: FrondEntries;
  /**
   * What every process carries beside its fronds, unless it states its own.
   * Ex: `[log()]`.
   */
  platform?: readonly Extension[];
  /** The project's apps, by their directory under `apps/`, where one differs from `platform:`. */
  apps?: { readonly [app in NameOf<'app'> | (string & {})]?: AppEntry };
  /**
   * The processes the apps reach, each with its url and the fronds it runs.
   * Ex: `{ blog: { url: 'http://127.0.0.1:4100', fronds: ['blog'] } }`.
   */
  processes?: Record<string, ProcessEntry>;
  /** What answers a port — a name, or the chain from the outside in. */
  ports?: PortChoice;
  /** The protocols this app serves beside its own calls — named here, made available by an import. */
  protocols?: ProtocolConfig;
  /**
   * How each name of the caller's state is kept between requests.
   * Ex: `{ cart: { cookie: { maxAge: 604800 } } }`.
   */
  state?: Record<string, StateEntry>;
  /**
   * The srvx middlewares around what `fougere serve` answers, outside in.
   * Ex: `{ use: [cors()] }`.
   */
  server?: ServerConfig;
}
