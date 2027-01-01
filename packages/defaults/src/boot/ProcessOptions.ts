import {
  FrondSettings,
  type CreateAppOptions,
  type FougereConfig,
  type ProcessPlacement,
} from '@fougere/core';
import { layerOf } from '../storage/resolveStorage.js';
import type { ResolvedStorage } from '../storage/ResolvedStorage.js';

/** What starts a process of a project, beside what its config says. */
export interface ProcessStart extends Pick<
  CreateAppOptions,
  'name' | 'vocabulary' | 'remoteTransport' | 'onEmit' | 'extensions'
> {
  config: FougereConfig;
  /** What it runs, where the rest answers, and what it carries. */
  placement: Pick<ProcessPlacement, 'only' | 'remotes' | 'platform'>;
  /** Every frond of the project, those its config brings included. */
  fronds: NonNullable<CreateAppOptions['fronds']>;
  storage?: ResolvedStorage;
  /** The sources are closed with the app: false when the caller opened them itself. */
  closesStorage?: boolean;
}

/** What `createApp` is handed for one process of a project — by the terminal, a host or a check alike. */
export class ProcessOptions {
  constructor(private readonly start: ProcessStart) {}

  get all(): CreateAppOptions {
    const {
      config,
      placement,
      storage,
      closesStorage = true,
      extensions = [],
      ...beside
    } = this.start;
    const { only, remotes, platform } = placement;

    return {
      ...beside,
      ...(storage && layerOf(storage)),
      fronds: new FrondSettings(config.fronds).loaded(this.start.fronds, only),
      elsewhere: this.start.fronds.filter(({ name }) => Object.hasOwn(remotes, name)),
      remotes,
      narrowed: only !== undefined,
      under: config.fronds,
      ports: config.ports,
      conventions: config.conventions,
      protocols: config.protocols,
      state: config.state,
      extensions: [...platform, ...extensions],
      ...(closesStorage && { onDispose: storage?.close }),
    };
  }
}
