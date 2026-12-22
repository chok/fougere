import type { Container } from '@fougere/container';
import type { Graph } from '@fougere/graph';
import type { SchemaView } from '@fougere/schema';
import type { Fronds } from '../../descriptor/Fronds.js';
import type { Constraint } from '../../extension/Constraint.js';
import type { TargetLock } from '../../extension/TargetLock.js';
import type { Storage } from '../../storage/Storage.js';
import { JOURNAL, type Journal } from '../../wire/Journal.js';
import type { Transport } from '../../wire/Transport.js';
import type { Peer } from './Peer.js';
import { relationGraph } from './relationGraph.js';
import { RemotePeer } from './RemotePeer.js';
import type { RowHosts } from './RowHosts.js';

/** What an app says of its rows: where each frond answers, and what each source keeps. */
export interface HostedRows {
  fronds: Fronds;
  container: Container;
  options: {
    remotes?: Record<string, string>;
    sourceOf?: (entityName: string) => string | undefined;
    enforces?: (source: string, constraint: Constraint) => boolean;
  };
  /** The other processes, absent when every frond runs here. */
  remotes: { transportAt(url: string): Transport; router: { route(address: string): Promise<{ transport: Transport }> } } | undefined;
  entityByName: ReadonlyMap<string, SchemaView>;
  frondOf: ReadonlyMap<string, string>;
  storageOf: (entity: string) => Storage | undefined;
  /** What keeps the targets of each source, by its name. */
  lockIn: (source: string) => TargetLock | undefined;
}

/** Where the rows of this app are hosted, read off its fronds and its sources. */
export class AppRowHosts implements RowHosts {
  /** The entities a release is written down in, whose own release writes nothing. */
  private readonly carryingRelease: ReadonlySet<string>;

  private graph: Graph | undefined;

  constructor(private readonly app: HostedRows) {
    const brought = app.fronds.filter((frond) => frond.fromExtension);
    this.carryingRelease = new Set(brought.flatMap((frond) => frond.entities.map((entity) => entity.name)));
  }

  hostedHere(entity: string): boolean {
    return !this.app.fronds.isRemote(this.app.frondOf.get(entity) ?? '');
  }

  sourceOf(entity: string): string | undefined {
    const { sourceOf } = this.app.options;

    return sourceOf ? sourceOf(entity) : 'default';
  }

  lockIn(source: string): TargetLock | undefined {
    return this.app.lockIn(source);
  }

  enforces(source: string, constraint: Constraint): boolean {
    return this.app.options.enforces?.(source, constraint) ?? false;
  }

  storageOf(entity: string): Storage | undefined {
    return this.app.storageOf(entity);
  }

  entities(): ReadonlyMap<string, SchemaView> {
    return this.app.entityByName;
  }

  relations(): Graph {
    return this.graph ??= relationGraph(this.app.entityByName);
  }

  peers(): readonly Peer[] {
    const { remotes, options } = this.app;
    if (!remotes) return [];

    return Object.values(options.remotes ?? {}).map((url) => new RemotePeer(() => remotes.transportAt(url)));
  }

  peerOf(entity: string): Peer | undefined {
    const { remotes } = this.app;

    return remotes && new RemotePeer(async () => (await remotes.router.route(entity)).transport);
  }

  journal(entity: string): Journal | undefined {
    return this.carryingRelease.has(entity) ? undefined : this.openJournal();
  }

  /** The journal a package brings, found once its frond is installed. */
  openJournal(): Journal | undefined {
    const { fronds, container } = this.app;
    for (const { name } of fronds.filter((frond) => frond.fromExtension)) {
      const scope = container.resolve<Container>(`frond:${name}`);
      if (scope.has(JOURNAL)) return scope.resolve<Journal>(JOURNAL);
    }

    return undefined;
  }
}
